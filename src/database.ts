import mongoose from 'mongoose';

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI environment variable is required.');
  }

  await mongoose.connect(mongoUri);
  console.log('MongoDB connected successfully.');
}
