const fs = require('fs');
const path = require('path');

// City configurations with bounding boxes
const cities = {
  Prague: {
    region: 'Prague',
    center: { lat: 50.0755, lng: 14.4378 },
    bounds: { minLat: 49.920283, maxLat: 50.254230, minLng: 14.062454, maxLng: 14.845230 }
  },
  Hamburg: {
    region: 'Hamburg',
    center: { lat: 53.5511, lng: 9.9937 },
    bounds: { minLat: 53.380052, maxLat: 53.707275, minLng: 9.674789, maxLng: 10.314743 }
  },
  Turin: {
    region: 'Turin',
    center: { lat: 45.0703, lng: 7.6869 },
    bounds: { minLat: 44.953137, maxLat: 45.165095, minLng: 7.478233, maxLng: 7.824303 }
  }
};

const NUM_FILES = 10;
const RECORDS_PER_FILE = 1_000_000; // 1,000,000 rows per file
const BATCH_SIZE = 100_000; // Write in batches

function randomInRange(min, max) {
  return min + Math.random() * (max - min);
}

function randomDate() {
  const year = 2018 + Math.floor(Math.random() * 5); // 2018-2022
  const month = String(Math.floor(Math.random() * 12) + 1).padStart(2, '0');
  const day = String(Math.floor(Math.random() * 28) + 1).padStart(2, '0');
  const hour = String(Math.floor(Math.random() * 24)).padStart(2, '0');
  const minute = String(Math.floor(Math.random() * 60)).padStart(2, '0');
  return `${year}-${month}-${day} ${hour}:${minute}:00`;
}

function generateFile(fileIndex) {
  // Rotate through cities for variety
  const cityKeys = Object.keys(cities);
  const cityKey = cityKeys[fileIndex % cityKeys.length];
  const city = cities[cityKey];
  
  const filename = `trips_part_${String(fileIndex + 1).padStart(2, '0')}.csv`;
  const filepath = path.join(__dirname, filename);
  
  console.log(`\n📄 File ${fileIndex + 1}/${NUM_FILES}: ${filename} (${cityKey})`);
  console.log(`   Generating ${RECORDS_PER_FILE.toLocaleString()} records...`);
  
  // Write header
  const header = 'region,origin_coord,destination_coord,datetime,datasource\n';
  fs.writeFileSync(filepath, header);
  
  const startTime = Date.now();
  let totalWritten = 0;
  
  while (totalWritten < RECORDS_PER_FILE) {
    const batchRecords = Math.min(BATCH_SIZE, RECORDS_PER_FILE - totalWritten);
    let batch = '';
    
    for (let i = 0; i < batchRecords; i++) {
      const originLat = randomInRange(city.bounds.minLat, city.bounds.maxLat);
      const originLng = randomInRange(city.bounds.minLng, city.bounds.maxLng);
      const destLat = randomInRange(city.bounds.minLat, city.bounds.maxLat);
      const destLng = randomInRange(city.bounds.minLng, city.bounds.maxLng);
      const datetime = randomDate();

      batch += `${city.region},"POINT (${originLng.toFixed(6)} ${originLat.toFixed(6)})","POINT (${destLng.toFixed(6)} ${destLat.toFixed(6)})",${datetime},synthetic_test\n`;
    }
    
    fs.appendFileSync(filepath, batch);
    totalWritten += batchRecords;
    
    const progress = ((totalWritten / RECORDS_PER_FILE) * 100).toFixed(1);
    process.stdout.write(`\r   Progress: ${progress}%`);
  }
  
  const totalTime = ((Date.now() - startTime) / 1000).toFixed(1);
  const fileSize = (fs.statSync(filepath).size / (1024 * 1024)).toFixed(2);
  
  console.log(`\n   ✅ Done: ${fileSize} MB in ${totalTime}s`);
  
  return filepath;
}

function main() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log(`  📊 Generating ${NUM_FILES} files x ${RECORDS_PER_FILE.toLocaleString()} rows = ${(NUM_FILES * RECORDS_PER_FILE).toLocaleString()} total`);
  console.log('═══════════════════════════════════════════════════════════');
  
  const files = [];
  const globalStart = Date.now();
  
  for (let i = 0; i < NUM_FILES; i++) {
    const filepath = generateFile(i);
    files.push(filepath);
  }
  
  const totalTime = ((Date.now() - globalStart) / 1000).toFixed(1);
  
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('  🎉 All files generated!');
  console.log('═══════════════════════════════════════════════════════════');
  console.log(`  Total time: ${totalTime} seconds`);
  console.log(`  Total records: ${(NUM_FILES * RECORDS_PER_FILE).toLocaleString()}`);
  console.log('  Files created:');
  files.forEach(f => {
    const size = (fs.statSync(f).size / (1024 * 1024)).toFixed(2);
    console.log(`    - ${path.basename(f)} (${size} MB)`);
  });
  
  console.log('\n  📤 To upload files one by one:');
  console.log('  ─────────────────────────────────────────────────────────');
  files.forEach(f => {
    console.log(`  curl -X POST -F "file=@${path.basename(f)}" http://localhost:3000/ingestion`);
  });
  console.log('');
}

main();
