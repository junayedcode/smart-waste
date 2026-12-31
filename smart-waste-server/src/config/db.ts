import mongoose from 'mongoose';
import { MongoClient, type Db } from 'mongodb';
import { env } from './env';

let mongoClient: MongoClient | null = null;
let connectionPromise: Promise<void> | null = null;

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1 && mongoClient) return;
  if (connectionPromise) return connectionPromise;

  connectionPromise = (async () => {
    mongoose.set('strictQuery', true);
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(env.mongodbUri, {
        dbName: env.mongodbDb,
        serverSelectionTimeoutMS: 10000,
      });
    }

    if (!mongoClient) {
      const client = new MongoClient(env.mongodbUri, {
        serverSelectionTimeoutMS: 10000,
      });
      try {
        await client.connect();
        mongoClient = client;
      } catch (error) {
        await client.close().catch(() => undefined);
        throw error;
      }
    }
  })().catch((error) => {
    connectionPromise = null;
    throw error;
  });

  return connectionPromise;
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
  connectionPromise = null;
}
