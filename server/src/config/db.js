import mongoose from 'mongoose';
import { config } from './env.js';

/**
 * Establish a Mongoose connection to MongoDB.
 * @param {string} [uri]
 */
export async function connectDatabase(uri = config.mongoUri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });
  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}
