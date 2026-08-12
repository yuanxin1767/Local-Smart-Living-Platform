const PI = Math.PI;
const EARTH_AXIS = 6378245;
const ECCENTRICITY = 0.006693421622965943;
const EARTH_RADIUS_METERS = 6371000;

function isOutsideChina(longitude, latitude) {
  return longitude < 72.004 || longitude > 137.8347 || latitude < 0.8293 || latitude > 55.8271;
}

function transformLatitude(x, y) {
  let value = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
  value += ((20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2) / 3;
  value += ((20 * Math.sin(y * PI) + 40 * Math.sin((y / 3) * PI)) * 2) / 3;
  value += ((160 * Math.sin((y / 12) * PI) + 320 * Math.sin((y * PI) / 30)) * 2) / 3;
  return value;
}

function transformLongitude(x, y) {
  let value = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
  value += ((20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2) / 3;
  value += ((20 * Math.sin(x * PI) + 40 * Math.sin((x / 3) * PI)) * 2) / 3;
  value += ((150 * Math.sin((x / 12) * PI) + 300 * Math.sin((x / 30) * PI)) * 2) / 3;
  return value;
}

export function wgs84ToGcj02(longitude, latitude) {
  const lng = Number(longitude);
  const lat = Number(latitude);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
    return null;
  }
  if (isOutsideChina(lng, lat)) {
    return { x: lng, y: lat };
  }

  let deltaLat = transformLatitude(lng - 105, lat - 35);
  let deltaLng = transformLongitude(lng - 105, lat - 35);
  const radianLat = (lat / 180) * PI;
  let magic = Math.sin(radianLat);
  magic = 1 - ECCENTRICITY * magic * magic;
  const sqrtMagic = Math.sqrt(magic);
  deltaLat = (deltaLat * 180) / (((EARTH_AXIS * (1 - ECCENTRICITY)) / (magic * sqrtMagic)) * PI);
  deltaLng = (deltaLng * 180) / ((EARTH_AXIS / sqrtMagic) * Math.cos(radianLat) * PI);

  return {
    x: lng + deltaLng,
    y: lat + deltaLat
  };
}

export function calculateDistanceMeters(fromX, fromY, toX, toY) {
  const startLng = Number(fromX);
  const startLat = Number(fromY);
  const endLng = Number(toX);
  const endLat = Number(toY);
  if (![startLng, startLat, endLng, endLat].every(Number.isFinite)) {
    return null;
  }

  const latDelta = ((endLat - startLat) * PI) / 180;
  const lngDelta = ((endLng - startLng) * PI) / 180;
  const startLatRadians = (startLat * PI) / 180;
  const endLatRadians = (endLat * PI) / 180;
  const value = Math.sin(latDelta / 2) ** 2
    + Math.cos(startLatRadians) * Math.cos(endLatRadians) * Math.sin(lngDelta / 2) ** 2;
  return EARTH_RADIUS_METERS * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

export function formatDistanceMeters(distance) {
  const value = Number(distance);
  if (!Number.isFinite(value)) {
    return '距离未知';
  }
  if (value < 1000) {
    return `${Math.round(value)}m`;
  }
  return `${(value / 1000).toFixed(1)}km`;
}
