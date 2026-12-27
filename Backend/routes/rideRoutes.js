import express from 'express';
import jwt from 'jsonwebtoken';
import Ride from '../models/Ride.js';
import User from '../models/User.js';

// Fictional grid coordinates in km; no external mapping or location data.
const places = Object.freeze({
  'Demo Station': [0, 0],
  'Demo Park': [3, 4],
  'Demo Museum': [6, 1],
  'Demo Market': [2, 7],
});
const idPattern = /^[a-f0-9]{24}$/i;
const transitions = Object.freeze({ requested: ['in_progress', 'cancelled'], in_progress: ['completed'], completed: [], cancelled: [] });

export function quoteDemo(pickup, dropoff) {
  if (typeof pickup !== 'string' || typeof dropoff !== 'string' ||
      !Object.hasOwn(places, pickup) || !Object.hasOwn(places, dropoff) || pickup === dropoff) return null;
  const [x1,y1] = places[pickup], [x2,y2] = places[dropoff];
  const distanceKm = Math.round(Math.hypot(x2-x1,y2-y1)*10)/10;
  return { pickup, dropoff, distanceKm, etaMinutes: Math.ceil(distanceKm / 25 * 60 + 3), farePaise: 3500 + Math.round(distanceKm * 1200) };
}

function output(ride) {
  return { id: String(ride._id), pickup: ride.pickup, dropoff: ride.dropoff, distanceKm: ride.distanceKm,
    etaMinutes: ride.etaMinutes, farePaise: ride.farePaise, status: ride.status, createdAt: ride.createdAt, updatedAt: ride.updatedAt };
}

export function createRideRouter({ rides = Ride, users = User, secret = () => process.env.JWT_SECRET } = {}) {
  const router = express.Router();
  router.use(async (req,res,next) => {
    const key = secret();
    if (typeof key !== 'string' || key.length < 32) return res.status(503).json({message:'Authentication unavailable'});
    const match = /^Bearer ([^\s]+)$/.exec(req.get('authorization') || '');
    if (!match) return res.status(401).json({message:'Sign in required'});
    let claims;
    try { claims = jwt.verify(match[1], key, { algorithms: ['HS256'] }); }
    catch { return res.status(401).json({message:'Invalid or expired session'}); }
    if (!claims || typeof claims.id !== 'string' || !idPattern.test(claims.id) || !Number.isFinite(claims.exp)) return res.status(401).json({message:'Invalid session'});
    try {
      if (!await users.exists({_id: claims.id})) return res.status(401).json({message:'Invalid session'});
      req.owner = claims.id;
      next();
    } catch { res.status(503).json({message:'Authentication unavailable'}); }
  });
  const readQuote = (req,res) => {
    const body = req.body;
    if (!body || Object.keys(body).some(k => !['pickup','dropoff'].includes(k))) {
      res.status(400).json({message:'Only pickup and dropoff are accepted'}); return null;
    }
    const quote = quoteDemo(body.pickup,body.dropoff);
    if (!quote) res.status(400).json({message:'Select two different fictional demo places'});
    return quote;
  };
  router.post('/quote', (req,res) => {
    const quote = readQuote(req,res);
    if (quote) res.json(quote);
  });
  router.post('/', async (req,res) => {
    const quote = readQuote(req,res);
    if (!quote) return;
    try { res.status(201).json(output(await rides.create({...quote,owner:req.owner}))); }
    catch { res.status(503).json({message:'Could not save demo ride'}); }
  });
  router.get('/', async (req,res) => {
    try { res.json((await rides.find({owner:req.owner}).sort({createdAt:-1,_id:-1}).limit(50)).map(output)); }
    catch { res.status(503).json({message:'Could not load rides'}); }
  });
  router.get('/:id', async (req,res) => {
    if (!idPattern.test(req.params.id)) return res.status(404).json({message:'Ride not found'});
    try {
      const ride = await rides.findOne({_id:req.params.id,owner:req.owner});
      if (!ride) return res.status(404).json({message:'Ride not found'});
      res.json(output(ride));
    } catch { res.status(503).json({message:'Could not load ride'}); }
  });
  router.patch('/:id/status', async (req,res) => {
    if (!idPattern.test(req.params.id)) return res.status(404).json({message:'Ride not found'});
    const { from, to } = req.body || {};
    if (!req.body || Object.keys(req.body).some(k=>!['from','to'].includes(k)) || typeof from !== 'string' || typeof to !== 'string' ||
        !Object.hasOwn(transitions,from) || !transitions[from].includes(to))
      return res.status(400).json({message:'Invalid demo transition'});
    try {
      // Atomic compare-and-set prevents stale or concurrent transitions.
      const ride = await rides.findOneAndUpdate({_id:req.params.id,owner:req.owner,status:from},{$set:{status:to}},{new:true,runValidators:true});
      if (ride) return res.json(output(ride));
      if (!await rides.exists({_id:req.params.id,owner:req.owner})) return res.status(404).json({message:'Ride not found'});
      res.status(409).json({message:'Ride changed. Refresh before trying again'});
    } catch { res.status(503).json({message:'Could not update ride'}); }
  });
  return router;
}
export default createRideRouter();
