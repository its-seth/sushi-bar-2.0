<?php
/*
 * daylight.php  (GET ?lat=6.93&lon=79.85)
 * Asks the Open-Meteo weather API (a second web service on another server)
 * whether the sun is up at the player's location, so the game can switch
 * between day mode and night mode.
 * Returns { ok, isDay, sunrise, sunset }   e.g. { ok: true, isDay: false, sunrise: "06:07", sunset: "17:52" }
 *
 * Privacy: the location is only passed on to Open-Meteo. It is never saved.
 *
 * Source: generated with Claude (Anthropic), December 2026.
 * Reviewed and adapted by: <your name>
 * Open-Meteo API: https://open-meteo.com/en/docs
 */

require_once __DIR__ . '/common.php';
// No require_login(): the login page uses this too, and no player data is involved.

// 1) Read and check the location the browser sent.
$lat = filter_input(INPUT_GET, 'lat', FILTER_VALIDATE_FLOAT);
$lon = filter_input(INPUT_GET, 'lon', FILTER_VALIDATE_FLOAT);
if (!is_float($lat) || !is_float($lon) || abs($lat) > 90 || abs($lon) > 180) {
    send_json(['ok' => false, 'error' => 'A valid location is needed.']);
}

// 2) Build the Open-Meteo request.
//    current=is_day        -> 1 if the sun is up right now, 0 if not
//    daily=sunrise,sunset  -> today's sunrise and sunset times
//    timezone=auto         -> times in the player's own time zone
$url = DAYLIGHT_API_URL . '?' . http_build_query([
    'latitude'      => round($lat, 2), // 2 decimals is about 1 km: enough for sunrise/sunset
    'longitude'     => round($lon, 2),
    'current'       => 'is_day',
    'daily'         => 'sunrise,sunset',
    'timezone'      => 'auto',
    'forecast_days' => 1,
]);

// 3) Call it with cURL, the same way fish_puzzle.php calls the Fish API.
$curl = curl_init($url);
curl_setopt($curl, CURLOPT_RETURNTRANSFER, true);
curl_setopt($curl, CURLOPT_TIMEOUT, 10);
curl_setopt($curl, CURLOPT_USERAGENT, 'SeasideSushiBar');
curl_setopt($curl, CURLOPT_CAINFO, __DIR__ . '/cacert.pem');
$reply = curl_exec($curl);
curl_close($curl);

$weather = json_decode($reply, true);
if (!isset($weather['current']['is_day'], $weather['daily']['sunrise'][0], $weather['daily']['sunset'][0])) {
    send_json(['ok' => false, 'error' => 'The daylight service can’t be reached.']);
}

// 4) Send back only what the game needs. "2026-12-03T17:52" -> "17:52"
send_json([
    'ok'      => true,
    'isDay'   => $weather['current']['is_day'] === 1,
    'sunrise' => substr($weather['daily']['sunrise'][0], 11, 5),
    'sunset'  => substr($weather['daily']['sunset'][0], 11, 5),
]);
