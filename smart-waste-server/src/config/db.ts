import mongoose from 'mongoose';
import { MongoClient, type Db } from 'mongodb';
import { env } from './env';

let mongoClient: MongoClient | null = null;

export async function connectDatabase(): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongodbUri, {
    dbName: env.mongodbDb,
    serverSelectionTimeoutMS: 10000,
  });

  mongoClient = new MongoClient(env.mongodbUri, {
    serverSelectionTimeoutMS: 10000,
  });
  await mongoClient.connect();
}

export function getMongoClient(): MongoClient {
  if (!mongoClient) {
    throw new Error('MongoDB client is not initialized. Call connectDatabase() first.');
  }
  return mongoClient;
}

export function getDatabaseName(): string | undefined {
  return env.mongodbDb || new URL(env.mongodbUri.replace('mongodb+srv://', 'mongodb://')).pathname.replace(/^\//, '') || undefined;
}

export function getDb(): Db {
  return getMongoClient().db(getDatabaseName());
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (mongoClient) {
    await mongoClient.close();
    mongoClient = null;
  }
}
