import mongoose from 'mongoose';

const rideSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  pickup: { type: String, required: true, immutable: true },
  dropoff: { type: String, required: true, immutable: true },
  distanceKm: { type: Number, required: true, immutable: true },
  etaMinutes: { type: Number, required: true, immutable: true },
  farePaise: { type: Number, required: true, immutable: true },
  status: { type: String, enum: ['requested','in_progress','completed','cancelled'], default: 'requested' },
}, { timestamps: true });
rideSchema.index({ owner: 1, createdAt: -1 });
export default mongoose.model('Ride', rideSchema);
