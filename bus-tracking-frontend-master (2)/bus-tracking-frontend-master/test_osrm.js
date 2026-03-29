const fetch = require('node-fetch');
async function test() {
  const url = 'https://router.project-osrm.org/route/v1/driving/79.8612,6.9271;79.8555,6.9333;79.8510,6.9380?overview=full&geometries=geojson';
  const res = await fetch(url);
  const data = await res.json();
  console.log("Code:", data.code);
  if (data.code !== 'Ok') {
    console.log(JSON.stringify(data, null, 2));
  } else {
    console.log("Found route with", data.routes[0].geometry.coordinates.length, "points");
  }
}
test();
