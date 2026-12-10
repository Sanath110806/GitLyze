import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connect to MongoDB using Mongoose, caching the connection promise across serverless invocations.
 * @param {string} [uri] - Optional MongoDB connection URI override.
 */
export async function connectDB(uri = env.mongodbUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!globalThis.__gitlyzeMongoPromise) {
    mongoose.set('strictQuery', true);
    globalThis.__gitlyzeMongoPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000,
      })
      .catch((err) => {
        globalThis.__gitlyzeMongoPromise = null;
        throw err;
      });
  }

  await globalThis.__gitlyzeMongoPromise;
  return mongoose.connection;
}
