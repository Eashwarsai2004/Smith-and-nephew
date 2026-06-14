import { Request, Response } from 'express';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';

interface Job {
  jobId: string;
  fileType: string;
  status: 'processing' | 'completed' | 'failed';
  percentComplete: number;
  error: string | null;
}

const jobs: Record<string, Job> = {};

export async function uploadFile(req: Request, res: Response) {
  const file = req.file;
  const fileType = req.body.fileType as 'calendar' | 'entity' | 'product';

  if (!file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  if (!fileType || !['calendar', 'entity', 'product'].includes(fileType)) {
    // Clean up uploaded file
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    return res.status(400).json({ error: 'Invalid or missing fileType. Must be calendar, entity, or product.' });
  }

  const jobId = `job_${Date.now()}`;
  
  // Set job initial status
  jobs[jobId] = {
    jobId,
    fileType,
    status: 'processing',
    percentComplete: 10,
    error: null
  };

  // Run python script in background
  const scriptPath = path.resolve(__dirname, '../scripts/import_data.py');
  
  console.log(`Starting background ingestion job ${jobId} for fileType: ${fileType}, path: ${file.path}`);
  
  const child = spawn('python', [
    scriptPath,
    '--file', file.path,
    '--type', fileType
  ]);

  // Log outputs to server console
  child.stdout.on('data', (data) => {
    console.log(`[Job ${jobId} stdout]: ${data.toString().trim()}`);
  });

  child.stderr.on('data', (data) => {
    console.error(`[Job ${jobId} stderr]: ${data.toString().trim()}`);
  });

  child.on('close', (code) => {
    // Delete temporary file
    try {
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
        console.log(`[Job ${jobId}] Cleaned up temp file: ${file.path}`);
      }
    } catch (err: any) {
      console.error(`[Job ${jobId}] Error deleting temp file:`, err.message);
    }

    if (code === 0) {
      jobs[jobId].status = 'completed';
      jobs[jobId].percentComplete = 100;
      console.log(`[Job ${jobId}] Ingestion completed successfully.`);
    } else {
      jobs[jobId].status = 'failed';
      jobs[jobId].percentComplete = 0;
      jobs[jobId].error = `Ingestion failed. Python script exited with code ${code}`;
      console.error(`[Job ${jobId}] Ingestion failed.`);
    }
  });

  res.status(202).json({
    message: 'File upload accepted. Ingestion processing in background.',
    jobId
  });
}

export async function getUploadStatus(req: Request, res: Response) {
  const jobId = req.params.jobId;
  const job = jobs[jobId];

  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }

  res.status(200).json(job);
}
