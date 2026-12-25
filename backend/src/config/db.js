import mongoose from 'mongoose';

let isMongoConnected = false;

/**
 * Connects to MongoDB using Mongoose.
 * Falls back gracefully to local JSON storage if MongoDB is unavailable in dev.
 */
export async function connectDB() {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    console.warn('[DB] MONGO_URI not set. Using local JSON fallback storage.');
    isMongoConnected = false;
    return false;
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 4000,
    });
    isMongoConnected = true;
    console.log(`[DB] Connected to MongoDB: ${mongoose.connection.host}`);
    return true;
  } catch (error) {
    isMongoConnected = false;
    console.warn(
      `[DB] Could not connect to MongoDB (${error.message}). Using local JSON fallback storage.`
    );
    return false;
  }
}

export function getDbStatus() {
  return isMongoConnected && mongoose.connection.readyState === 1;
}
