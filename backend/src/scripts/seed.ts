import { spawn } from 'child_process';
import path from 'path';

console.log('Spawning Python seeder and data transform script...');

const scriptPath = path.join(__dirname, 'import_data.py');

// Execute: python <scriptPath> --init --seed
const child = spawn('python', [scriptPath, '--init', '--seed']);

child.stdout.on('data', (data) => {
  process.stdout.write(data.toString());
});

child.stderr.on('data', (data) => {
  process.stderr.write(data.toString());
});

child.on('close', (code) => {
  if (code === 0) {
    console.log('Seeder script completed successfully.');
  } else {
    console.error(`Seeder script failed with exit code: ${code}`);
    process.exit(code || 1);
  }
});
