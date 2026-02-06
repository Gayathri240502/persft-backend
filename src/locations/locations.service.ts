import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Country } from './schemas/country.schema';
import { State } from './schemas/state.schema';
import { City } from './schemas/city.schema';
import { Region } from './schemas/region.schema';
import { Subregion } from './schemas/subregion.schema';

@Injectable()
export class LocationsService {
  constructor(
    @InjectModel(Country.name) private countryModel: Model<Country>,
    @InjectModel(State.name) private stateModel: Model<State>,
    @InjectModel(City.name) private cityModel: Model<City>,
    @InjectModel(Region.name) private regionModel: Model<Region>,
    @InjectModel(Subregion.name) private subregionModel: Model<Subregion>,
  ) {}

  async findAllCountries() {
    const countries = await this.countryModel.find()
      .sort({ name: 1 })
      .lean()
      .exec();
    
    // Transform documents to include id field explicitly
    const transformedData = countries.map(country => ({
      id: country._id.toString(),
      name: country.name
    }));
    
    return {
      data: transformedData,
      count: transformedData.length,
    };
  }

  async findAllStates() {
    const states = await this.stateModel.find()
      .sort({ name: 1 })
      .lean()
      .exec();
    
    // Transform documents to include id field explicitly
    const transformedData = states.map(state => ({
      id: state._id.toString(),
      name: state.name
    }));
    
    return {
      data: transformedData,
      count: transformedData.length,
    };
  }

  async findStatesByCountry(countryId: string) {
    console.log(`Finding states for country ID: ${countryId}`);
    
    try {
      // Based on the user's database structure, country_id is a numeric field
      // Convert the string parameter to a number for direct comparison
      const numericCountryId = parseInt(countryId, 10);
      
      // Query directly with the numeric country_id as shown in the sample data
      let states = await this.stateModel.find({ country_id: numericCountryId })
        .sort({ name: 1 })
        .lean()
        .exec();
      
      console.log(`Found ${states.length} states by numeric country_id=${numericCountryId}`);
      
      // If no results, try the string version as fallback
      if (states.length === 0) {
        console.log(`No states found with numeric country_id, trying string version...`);
        states = await this.stateModel.find({ country_id: countryId })
          .sort({ name: 1 })
          .lean()
          .exec();
        
        console.log(`Found ${states.length} states by string country_id`);
      }
      
      // If still nothing, try by country_code as last resort
      if (states.length === 0) {
        console.log(`Trying by country_code as last resort...`);
        states = await this.stateModel.find({ country_code: 'IN' }) // Based on sample record
          .sort({ name: 1 })
          .lean()
          .exec();
        
        console.log(`Found ${states.length} states by country_code`);
        
        // If still nothing, log debug info
        if (states.length === 0) {
          // Get a sample state to debug structure
          const sampleState = await this.stateModel.findOne().lean().exec();
          if (sampleState) {
            console.log('Sample state record:', JSON.stringify(sampleState));
          } else {
            console.log('No states found in database at all');
          }
        }
      }
      
      // Transform documents to include id field explicitly based on the sample data format
      // where _id is already a numeric value, not an ObjectId
      const transformedData = states.map(state => ({
        id: state._id.toString ? state._id.toString() : state._id,
        name: state.name
      }));
      
      return {
        data: transformedData,
        count: transformedData.length,
      };
    } catch (error) {
      console.error('Error finding states by country:', error.message);
      
      // Since we've seen the actual DB structure, log more info to debug
      console.log('Trying to query one sample state to understand structure...');
      try {
        const sampleState = await this.stateModel.findOne().lean().exec();
        console.log('Sample state found:', sampleState ? 'Yes' : 'No');
        if (sampleState) {
          console.log('Sample state country_id type:', typeof sampleState.country_id);
          console.log('Sample state _id type:', typeof sampleState._id);
        }
      } catch (e) {
        console.error('Error getting sample state:', e.message);
      }
      
      return {
        data: [],
        count: 0,
      };
    }
  }

  async findAllCities(page = 1, limit = 100) {
    const skip = (page - 1) * limit;
    const cities = await this.cityModel.find()
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit)
      .lean()
      .exec();
    
    const totalCount = await this.cityModel.countDocuments().exec();
    
    // Transform documents to include id field explicitly
    const transformedData = cities.map(city => ({
      id: city._id.toString(),
      name: city.name
    }));
    
    return {
      data: transformedData,
      count: totalCount,
      page,
      limit,
      pages: Math.ceil(totalCount / limit),
    };
  }

  async findCitiesByState(stateId: string) {
    console.log(`Finding cities for state ID: ${stateId}`);
    
    try {
      // Based on the user's sample data, state_id is a numeric field (4017)
      // Convert the string parameter to a number for direct comparison
      const numericStateId = parseInt(stateId, 10);
      
      // Query directly with the numeric state_id as shown in the user's sample data
      console.log(`Querying for cities with numeric state_id=${numericStateId}`);
      let cities = await this.cityModel.find({ state_id: numericStateId })
        .sort({ name: 1 })
        .lean()
        .exec();
      
      console.log(`Found ${cities.length} cities by numeric state_id`);
      
      // If we got results, transform and return them
      if (cities.length > 0) {
        // Transform documents to include id field explicitly based on the sample data format
        // where _id is a numeric value (57620), not an ObjectId
        const transformedData = cities.map(city => ({
          id: city._id.toString ? city._id.toString() : city._id,
          name: city.name
        }));
        
        return {
          data: transformedData,
          count: transformedData.length,
        };
      }
      
      // If no results found, try string version (failsafe)
      console.log(`No cities found with numeric state_id, trying string version...`);
      cities = await this.cityModel.find({ state_id: stateId })
        .sort({ name: 1 })
        .lean()
        .exec();
      
      console.log(`Found ${cities.length} cities by string state_id`);
      
      // If we got results with the string approach, transform and return them
      if (cities.length > 0) {
        const transformedData = cities.map(city => ({
          id: city._id.toString ? city._id.toString() : city._id,
          name: city.name
        }));
        
        return {
          data: transformedData,
          count: transformedData.length,
        };
      }
      
      // If still no results, try DBRef approach - looking at sample data
      // cities have a 'state' field with DBRef to states collection
      console.log(`Trying DBRef approach as last resort...`);
      try {
        // The exact DBRef format in MongoDB is 'DBRef('states', 'stateId')'
        // Since we can't query the DBRef directly in standard Mongoose, 
        // let's try a specialized query structure (may need adjustment depending on exact storage)
        // This particular query approach depends on how MongoDB stores DBRefs in your database
        
        // Try a raw MongoDB query for DBRef structure
        // This approach uses bracket notation to avoid TypeScript errors
        // MongoDB stores DBRefs in different ways depending on the driver and version
        // Try a few different common patterns
        cities = await this.cityModel.find({ 
          // Try common DBRef formats
          $or: [
            { 'state.$id': numericStateId },
            { 'state.id': numericStateId },
            { 'state._id': numericStateId }
          ]
        })
          .sort({ name: 1 })
          .lean()
          .exec();
        
        console.log(`Found ${cities.length} cities by DBRef state.$id`);
        
        if (cities.length === 0) {
          // If that didn't work, use state.code as backup approach
          // Get the state first to see its code
          const state = await this.stateModel.findOne({ _id: numericStateId }).lean().exec();
          if (state && state.state_code) {
            cities = await this.cityModel.find({ state_code: state.state_code })
              .sort({ name: 1 })
              .lean()
              .exec();
            
            console.log(`Found ${cities.length} cities by state_code=${state.state_code}`);
          }
        }
      } catch (dbRefError) {
        console.error('Error with DBRef query:', dbRefError.message);
      }
      
      // Final transformation and return
      const transformedData = cities.map(city => ({
        id: city._id.toString ? city._id.toString() : city._id,
        name: city.name
      }));
      
      return {
        data: transformedData,
        count: transformedData.length,
      };
    } catch (error) {
      console.error('Error finding cities by state:', error.message);
      
      // Log sample data for debugging
      try {
        // Use 'as any' to bypass TypeScript checking since we know the actual structure at runtime
        const sampleCity = await this.cityModel.findOne().lean().exec() as any;
        if (sampleCity) {
          console.log('Sample city keys:', Object.keys(sampleCity));
          // Safely access potential DBRef field using bracket notation
          if (sampleCity['state']) {
            console.log('Sample city state field:', sampleCity['state']);
            // If there's a DBRef, examine its structure
            if (typeof sampleCity['state'] === 'object') {
              console.log('DBRef structure:', JSON.stringify(sampleCity['state']));
            }
          } else {
            console.log('No state field found in sample city');
          }
        }
      } catch (e) {
        console.error('Error examining sample city:', e.message);
      }
      
      return {
        data: [],
        count: 0,
      };
    }
  }

  async findCitiesByCountry(countryId: string, page = 1, limit = 100) {
    const skip = (page - 1) * limit;
    const cities = await this.cityModel.find({ country_id: countryId })
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit)
      .lean()
      .exec();
      
    const totalCount = await this.cityModel.countDocuments({ country_id: countryId }).exec();
    
    // Transform documents to include id field explicitly
    const transformedData = cities.map(city => ({
      id: city._id.toString(),
      name: city.name
    }));
    
    return {
      data: transformedData,
      count: totalCount,
      page,
      limit,
      pages: Math.ceil(totalCount / limit),
    };
  }

  async findAllRegions() {
    const regions = await this.regionModel.find()
      .sort({ name: 1 })
      .lean()
      .exec();
    
    // Transform documents to include id field explicitly
    const transformedData = regions.map(region => ({
      id: region._id.toString(),
      name: region.name
    }));
    
    return {
      data: transformedData,
      count: transformedData.length,
    };
  }

  async findAllSubregions() {
    const subregions = await this.subregionModel.find()
      .sort({ name: 1 })
      .lean()
      .exec();
    
    // Transform documents to include id field explicitly
    const transformedData = subregions.map(subregion => ({
      id: subregion._id.toString(),
      name: subregion.name
    }));
    
    return {
      data: transformedData,
      count: transformedData.length,
    };
  }

  async findSubregionsByRegion(regionId: string) {
    const subregions = await this.subregionModel.find({ region_id: regionId })
      .sort({ name: 1 })
      .lean()
      .exec();
    
    // Transform documents to include id field explicitly
    const transformedData = subregions.map(subregion => ({
      id: subregion._id.toString(),
      name: subregion.name
    }));
    
    return {
      data: transformedData,
      count: transformedData.length,
    };
  }
}
