import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { UserDetails } from "./interfaces/user-details.interface";
import axios from "axios";

@Injectable()
export class KeycloakService{
    private readonly keycloakUrl:string;
    private readonly clientId:string;
    private readonly clientSecret:string;
    private readonly realm:string;
    private readonly authUrl: string;

    constructor(private configService:ConfigService){
        this.keycloakUrl = this.configService.getOrThrow<string>('KEYCLOAK_URL');
    this.clientId = this.configService.getOrThrow<string>('KEYCLOAK_CLIENT_ID');
    this.clientSecret = this.configService.getOrThrow<string>(
      'KEYCLOAK_CLIENT_SECRET',
    );
    this.realm = this.configService.getOrThrow<string>('KEYCLOAK_REALM');
    this.authUrl = `${this.keycloakUrl}/realms/${this.realm}/protocol/openid-connect/token`;
    }

    async createUserInKeycloak(userDetails:UserDetails){
        const userData = {
            username: userDetails?.username,
            email:userDetails?.email,
            firstName:userDetails?.firstName,
            lastName:userDetails?.lastName,
            enabled:userDetails.enabled,
            credentials:[
                {
                    type:"password",
                    value:userDetails.password,
                },
            ],
        };
        const token = await this.getAdminToken();
        try {
            const response = await axios.post(
              `${this.keycloakUrl}/admin/realms/${this.realm}/users`,
              userData,
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
              },
            );
            const userLocationHeader = response.headers.location;
            const userUUID = userLocationHeader?.split('/').pop();
            if (!userUUID) {
              throw new Error('User UUID not found');
            }
            const rolesResponse = await axios.get(
              `${this.keycloakUrl}/admin/realms/${this.realm}/roles`,
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
              },
            );
            
            // Find all roles that match the roles in userDetails.role array
            const rolesToAssign: Array<{ id: string; name: string }> = [];
            for (const roleName of userDetails.role) {
              const role = rolesResponse.data.find(
                (r: { name: string }) => r.name === roleName,
              );
              if (!role) {
                throw new Error('None of the specified roles were found in the realm');
                continue;
              }
              rolesToAssign.push(role);
            }
            
            if (rolesToAssign.length === 0) {
              throw new Error('None of the specified roles were found in the realm');
            }
            
            await axios.post(
              `${this.keycloakUrl}/admin/realms/${this.realm}/users/${userUUID}/role-mappings/realm`,
              rolesToAssign,
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
              },
            );
            return userUUID;
          } catch (error) {
            throw new Error('Failed to create user in keycloak');
          }
    }
    async updateUserInKeycloak(userUUID: string, userDetails: UserDetails):Promise<any>{
        const token = await this.getAdminToken();
        let user;
        try{
            user = await axios.get(
                `${this.keycloakUrl}/admin/realms/${this.realm}/users/${userUUID}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
            );

        }catch(error){
            throw new Error('Unable to fetch user details from keycloak while updating');
        }
        if (!user) {
            throw new Error('User not found in keycloak');
          }
        if(userDetails.username && userDetails.username.toLocaleLowerCase()!==user.data.username){
          const isUsernameTaken = await this.userExistsByUsername(
            userDetails.username,
          );
          if (isUsernameTaken) {
            throw new Error('Username is already taken in keycloak');
          }
        }

        if (
          userDetails.email &&
          userDetails.email.toLocaleLowerCase() !== user.data.email
        ) {
          const isUsernameTaken = await this.userExistsByEmail(userDetails.email);
          if (isUsernameTaken) {
            throw new Error('Email is already taken in keycloak');
          }
        }
        const updatedUserData: any = {};
    if (userDetails.username) {
      updatedUserData.username = userDetails.username;
    }
    if (userDetails.email) {
      updatedUserData.email = userDetails.email;
    }
    if (userDetails.firstName) {
      updatedUserData.firstName = userDetails.firstName;
    }
    if (userDetails.lastName) {
      updatedUserData.lastName = userDetails.lastName;
    }
    if (Object.keys(userDetails).includes('enabled')) {
      updatedUserData.enabled = userDetails.enabled;
    }
    try {
      const updateResponse = await axios.put(
        `${this.keycloakUrl}/admin/realms/${this.realm}/users/${userUUID}`,
        updatedUserData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        },
      );
      if (updateResponse.status !== 204) {
        throw new Error('Failed to update user in keycloak');
      }
    } catch (error) {
      throw new Error('Unable to update user in keycloak');
    }
    if (userDetails.role.length>0)
      {
        try {
          const currentRolesResponse = await axios.get(
            `${this.keycloakUrl}/admin/realms/${this.realm}/users/${userUUID}/role-mappings/realm`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
            },
          );
  
          const removeRolePromises = currentRolesResponse.data.map(
            (role: { id: string }) =>
              axios.delete(
                `${this.keycloakUrl}/admin/realms/${this.realm}/users/${userUUID}/role-mappings/realm`,
                {
                  headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                  },
                  data: [role],
                },
              ),
          );
          await Promise.all(removeRolePromises);
        } catch (error) {
          throw new Error('Unable to delete existing roles from user');
        }
        try {
          const rolesResponse = await axios.get(
            `${this.keycloakUrl}/admin/realms/${this.realm}/roles`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
            },
          );
          
          // Find all roles that match the roles in userDetails.role array
          const rolesToAssign: Array<{ id: string; name: string }> = [];
          for (const roleName of userDetails.role) {
            const role = rolesResponse.data.find(
              (r: { name: string }) => r.name === roleName,
            );
            if (!role) {
              console.warn(`Role '${roleName}' not found in realm`);
              continue;
            }
            rolesToAssign.push(role);
          }
          
          if (rolesToAssign.length === 0) {
            throw new Error('None of the specified roles were found in the realm');
          }
          
          const res = await axios.post(
            `${this.keycloakUrl}/admin/realms/${this.realm}/users/${userUUID}/role-mappings/realm`,
            rolesToAssign,
            {
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
            },
          );
          if (res.status !== 204) {
            throw new Error('unable to update user roles in keycloak');
          }
          return { message: 'User updated successfully in keycloak' };
        } catch (error) {
          throw new Error('unable to update role of user in keycloak');
        }
      }
    }


    async searchUser(query: string, type: 'username' | 'email'): Promise<any> {
        try {
          const url = `${this.keycloakUrl}/admin/realms/${this.realm}/users?${type}=${query}`;
          const response = await axios.get(url, {
            headers: {
              Authorization: `Bearer ${await this.getAdminToken()}`,
            },
          });
          return response.data;
        } catch (error) {
          throw new Error(
            `Error querying Keycloak: ${error.response?.data?.error || error.message}`,
          );
        }
      }
    
      async userExistsByEmail(query: string): Promise<boolean> {
        const usersByEmail = await this.searchUser(query, 'email');
        if (usersByEmail.length > 0) {
          return true;
        }
        return false;
      }
    
      async userExistsByUsername(query: string): Promise<boolean> {
        const usersByUsername = await this.searchUser(query, 'username');
        if (usersByUsername.length > 0) {
          return true;
        }
        return false;
      }
    async getAdminToken(): Promise<string> {
        const response = await axios.post(
          this.authUrl,
          new URLSearchParams({
            client_id: this.clientId,
            client_secret: this.clientSecret,
            grant_type: 'client_credentials',
          }),
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
            },
          },
        );
        if (response.status !== 200) {
          throw new Error('Unable to fetch admin token');
        }
        return response.data.access_token;
      }
      async loginUser(username: string, password: string): Promise<string> {
        try {
          const response = await axios.post(
            this.authUrl,
            new URLSearchParams({
              client_id: this.clientId,
              client_secret: this.clientSecret,
              username,
              password,
              grant_type: 'password',
            }),
            {
              headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
              },
            },
          );
          if (response.status !== 200) {
            throw new Error('Invalid Credentials');
          }
          return response.data;
        } catch (error) {
          throw new Error('Invalid Credentials');
        }
      }

      /**
       * Get user by UUID from Keycloak
       */
      async getUserByUUID(userId: string) {
        const token = await this.getAdminToken();
        try {
          const response = await axios.get(
            `${this.keycloakUrl}/admin/realms/${this.realm}/users/${userId}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
            },
          );
          return response.data;
        } catch (error) {
          throw new Error(`User not found: ${userId}`);
        }
      }

      /**
       * Change user password in Keycloak
       */
      async changeUserPassword(userId: string, newPassword: string) {
        const token = await this.getAdminToken();
        try {
          const response = await axios.put(
            `${this.keycloakUrl}/admin/realms/${this.realm}/users/${userId}/reset-password`,
            {
              type: 'password',
              value: newPassword,
              temporary: false,
            },
            {
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
            },
          );
          return response.status === 204;
        } catch (error) {
          throw new Error(`Failed to change password for user: ${userId}`);
        }
      }

      /**
       * Verify user's current password by attempting login
       */
      async verifyCurrentPassword(username: string, password: string): Promise<boolean> {
        try {
          await this.loginUser(username, password);
          return true;
        } catch (error) {
          return false;
        }
      }
}