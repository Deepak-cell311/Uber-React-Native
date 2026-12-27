export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/$/, '');
export async function rideApi(token, path = '', method = 'GET', body) {
  if (!token) throw new Error('Sign in again to access demo rides.');
  const response = await fetch(API_URL + '/api/rides' + path, {
    method, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Ride request failed.');
  return data;
}
