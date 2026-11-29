// Device identity is separate from viewport shape: a narrow desktop is not a phone.
export function isSmartphone({userAgent='',uaMobile=false}={}) {
  const ua=String(userAgent);
  if(/iPad|Tablet|Macintosh|Windows NT|CrOS/i.test(ua)) return false;
  if(/iPhone|iPod|Windows Phone|BlackBerry|BB10|Opera Mini/i.test(ua)) return true;
  if(/Android/i.test(ua)) return /Mobile/i.test(ua)||uaMobile===true;
  return uaMobile===true && /Mobile/i.test(ua);
}

export function shouldShowRotationHint(device,portrait) {
  return isSmartphone(device) && portrait;
}
