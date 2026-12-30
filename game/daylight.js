// Works out how dark it is outside from the date, the time and roughly where the PC is.
// The place comes from the PC's time zone, so nothing has to be asked for or looked up online.
const Daylight = (() => {
  // Time zones and a point in the middle of where most of their people live: latitude, longitude.
  const PLACES = `Europe/London 52.5 -1.5|Europe/Dublin 53 -7|Europe/Lisbon 39 -9|Europe/Madrid 40 -3|Europe/Paris 47 2|Europe/Brussels 51 4|Europe/Amsterdam 52 5|Europe/Luxembourg 50 6
Europe/Berlin 51 10|Europe/Zurich 47 8|Europe/Rome 43 12|Europe/Vienna 48 15|Europe/Prague 50 15|Europe/Budapest 47 19|Europe/Warsaw 52 20|Europe/Copenhagen 56 11|Europe/Oslo 60 10|Europe/Stockholm 59 16
Europe/Helsinki 61 25|Europe/Tallinn 59 25|Europe/Riga 57 24|Europe/Vilnius 55 24|Europe/Athens 38 23|Europe/Sofia 43 24|Europe/Bucharest 45 26|Europe/Belgrade 45 20|Europe/Zagreb 45 16|Europe/Kiev 49 31|Europe/Kyiv 49 31
Europe/Istanbul 40 31|Europe/Moscow 55 38|Europe/Minsk 54 28|Europe/Malta 36 14|Atlantic/Reykjavik 64 -21|Atlantic/Canary 28 -16|Atlantic/Madeira 33 -17|Atlantic/Azores 38 -26|Arctic/Longyearbyen 78 16
America/New_York 40 -77|America/Detroit 43 -84|America/Toronto 44 -79|America/Montreal 46 -73|America/Halifax 45 -63|America/St_Johns 48 -53|America/Chicago 38 -92|America/Winnipeg 50 -97|America/Regina 51 -105
America/Denver 40 -107|America/Phoenix 33 -112|America/Boise 44 -116|America/Edmonton 52 -114|America/Los_Angeles 37 -120|America/Vancouver 49 -123|America/Anchorage 61 -150|Pacific/Honolulu 21 -158
America/Mexico_City 20 -100|America/Havana 22 -80|America/Jamaica 18 -77|America/Puerto_Rico 18 -66|America/Panama 9 -80|America/Costa_Rica 10 -84|America/Guatemala 15 -91|America/Bogota 5 -74|America/Caracas 10 -67
America/Lima -11 -77|America/Guayaquil -2 -79|America/La_Paz -17 -66|America/Santiago -34 -71|America/Buenos_Aires -34 -60|America/Argentina/Buenos_Aires -34 -60|America/Montevideo -34 -56|America/Asuncion -25 -57|America/Sao_Paulo -22 -47|America/Bahia -13 -39|America/Manaus -3 -60
Africa/Casablanca 33 -7|Africa/Algiers 36 3|Africa/Tunis 36 10|Africa/Tripoli 32 14|Africa/Cairo 30 31|Africa/Lagos 8 6|Africa/Accra 6 -1|Africa/Nairobi -1 37|Africa/Addis_Ababa 9 39|Africa/Johannesburg -29 27|Africa/Harare -18 31
Asia/Jerusalem 32 35|Asia/Beirut 34 36|Asia/Amman 32 36|Asia/Baghdad 33 44|Asia/Riyadh 24 45|Asia/Dubai 25 55|Asia/Tehran 34 52|Asia/Kabul 34 68|Asia/Karachi 29 70|Asia/Kolkata 22 78|Asia/Calcutta 22 78|Asia/Colombo 7 80|Asia/Kathmandu 28 85|Asia/Dhaka 24 90
Asia/Yangon 18 96|Asia/Bangkok 14 101|Asia/Saigon 13 107|Asia/Ho_Chi_Minh 13 107|Asia/Singapore 1 104|Asia/Kuala_Lumpur 3 102|Asia/Jakarta -7 109|Asia/Manila 14 121|Asia/Shanghai 32 115|Asia/Hong_Kong 22 114|Asia/Taipei 24 121|Asia/Seoul 37 127|Asia/Tokyo 36 138
Asia/Almaty 45 75|Asia/Tashkent 41 68|Asia/Yekaterinburg 56 60|Asia/Novosibirsk 55 83|Asia/Vladivostok 44 132|Australia/Perth -32 116|Australia/Darwin -13 131|Australia/Adelaide -35 139|Australia/Brisbane -26 153|Australia/Sydney -34 150|Australia/Melbourne -38 145|Australia/Hobart -42 147
Pacific/Auckland -39 175|Pacific/Fiji -18 178|Pacific/Guam 13 145`;
  const table = Object.fromEntries(PLACES.split(/[|\n]/).map(s => { const [k, lat, lon] = s.trim().split(' '); return [k, [+lat, +lon]]; }));

  let zone = '', asked = -Infinity; // which one this computer's in. It's slow to ask, and it's wanted many times in every picture, so it's only done once a minute
  function place(now) {
    if (performance.now() - asked > 60000) { asked = performance.now(); zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; }
    if (table[zone]) return table[zone];
    // Somewhere not listed: the clock gives the longitude, and summer time tells north from south.
    const jan = -new Date(now.getFullYear(), 0, 1).getTimezoneOffset(), jul = -new Date(now.getFullYear(), 6, 1).getTimezoneOffset();
    return [jan === jul ? 15 : jul > jan ? 45 : -35, Math.min(jan, jul) / 4];
  }

  // How high the sun is, in degrees; below 0 it has set. Good to a fraction of a degree.
  const RAD = Math.PI / 180, sin = d => Math.sin(d * RAD), cos = d => Math.cos(d * RAD);
  function height(when, [lat, lon]) {
    const n = when / 86400000 - 10957.5; // days since noon on 1 January 2000
    const g = 357.528 + 0.9856003 * n, l = 280.46 + 0.9856474 * n + 1.915 * sin(g) + 0.02 * sin(2 * g), tilt = 23.439;
    const up = Math.asin(sin(tilt) * sin(l)), along = Math.atan2(cos(tilt) * sin(l), cos(l)) / RAD, turn = 280.46062 + 360.98564737 * n + lon - along;
    return Math.asin(sin(lat) * Math.sin(up) + cos(lat) * Math.cos(up) * cos(turn)) / RAD;
  }

  // 0 in daylight, 1 once it's dark, and in between while the sun goes down: a bit over an hour in Britain.
  const DAY = 4, DARK = -5;
  const darkness = (when, at) => { const t = Math.min(1, Math.max(0, (DAY - height(when, at)) / (DAY - DARK))); return t * t * (3 - 2 * t); };
  const evening = (now = api.now()) => darkness(+now, place(now));

  // When it gets dark today, looking from midday to midnight and a little past: { from, to }, or 'day' or 'night' if it doesn't change.
  function tonight(now = api.now()) {
    const at = place(now), noon = +new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
    let from = null;
    for (let m = 0; m <= 15 * 60; m++) {
      const d = darkness(noon + m * 60000, at);
      if (from === null && d > 0) { if (!m) { if (d >= 1) return 'night'; } from = new Date(noon + m * 60000); }
      if (d >= 1) return { from, to: new Date(noon + m * 60000) };
    }
    return from ? { from, to: null } : 'day';
  }
  // How far round from the sun the moon is, in degrees: 0 at new moon, 90 at the first half moon, 180 when it's full and 270 at the last half. Good to about a degree, and it moves 12 of them in a day.
  function round(when) {
    const n = when / 86400000 - 10957.5, d = 297.850 + 12.19074912 * n, m = 134.963 + 13.06499295 * n;
    return ((d + 6.289 * sin(m) - 2.100 * sin(357.528 + 0.9856003 * n) + 1.274 * sin(2 * d - m) + 0.658 * sin(2 * d) + 0.214 * sin(2 * m)) % 360 + 360) % 360;
  }
  // The same for tonight, as it is at nine o'clock, so that it only changes once a day, at noon, when there's no moon to be seen.
  function moon(now = api.now()) { const t = new Date(+now - 12 * 3600000); return Math.round(round(+new Date(t.getFullYear(), t.getMonth(), t.getDate(), 21))) % 360; }
  // A few days of the year are different in the shed, or outside it: see shed.js, village.js and life.js. Christmas lasts until the morning after New Year's Eve, so that nothing's put away on the stroke of midnight,
  // the horse comes down off the hill for the whole of midsummer's night, and April fools are over at noon.
  function special(now = api.now()) {
    const m = now.getMonth() + 1, d = now.getDate(), h = now.getHours(), is = (a, b) => m === a && d === b;
    return m === 12 || is(1, 1) && h < 6 ? 'christmas' : is(11, 5) ? 'bonfire' : is(10, 31) ? 'halloween' : is(4, 23) ? 'george' : is(2, 14) ? 'valentine' : is(4, 1) && h < 12 ? 'fool' : is(...easter(now.getFullYear())) ? 'easter' : is(5, 1) ? 'may' : is(6, 24) && h >= 12 || is(6, 25) && h < 6 ? 'midsummer' : m === 8 && d >= 17 && d <= 19 ? 'fete' : '';
  }
  function easter(y) { // the month and the day: the first Sunday after the first full moon of spring, worked out the way the Church does it
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114; return [Math.floor(n / 31), n % 31 + 1];
  }
  const newYear = (now = api.now()) => (now - new Date(now.getMonth() ? now.getFullYear() + 1 : now.getFullYear(), 0, 1)) / 1000; // how many seconds it is since midnight on New Year's Eve, or until then if it's less than nothing
  // Everything that depends on the date or the time asks now(), and light() says how dark to make it for the Lighting setting.
  const api = { now: () => new Date(), light: how => how === 'auto' ? evening() : how === 'on' ? 1 : 0, evening, tonight, height, place, special, easter, newYear, moon };
  return api;
})();
