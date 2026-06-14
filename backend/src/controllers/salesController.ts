import { Request, Response } from 'express';
import * as salesService from '../services/salesService';

function parseFilters(req: Request) {
  const { startDate, endDate, region, country, cluster, franchise, brandFamily } = req.query;
  return {
    startDate: startDate ? String(startDate) : undefined,
    endDate: endDate ? String(endDate) : undefined,
    region: region ? String(region) : undefined,
    country: country ? String(country) : undefined,
    cluster: cluster ? String(cluster) : undefined,
    franchise: franchise ? String(franchise) : undefined,
    brandFamily: brandFamily ? String(brandFamily) : undefined
  };
}

export async function getKPIsController(req: Request, res: Response) {
  try {
    const filters = parseFilters(req);
    const kpis = await salesService.getKPIs(filters);
    res.status(200).json(kpis);
  } catch (err: any) {
    console.error('Error in getKPIsController:', err.message);
    res.status(500).json({ error: 'Failed to retrieve KPI metrics' });
  }
}

export async function getSalesTrendController(req: Request, res: Response) {
  try {
    const filters = parseFilters(req);
    const groupby = req.query.groupby as 'month' | 'quarter' | 'year';
    const trend = await salesService.getSalesTrend(filters, groupby || 'month');
    res.status(200).json(trend);
  } catch (err: any) {
    console.error('Error in getSalesTrendController:', err.message);
    res.status(500).json({ error: 'Failed to retrieve sales trends' });
  }
}

export async function getProductSummaryController(req: Request, res: Response) {
  try {
    const filters = parseFilters(req);
    const productSummary = await salesService.getProductSummary(filters);
    res.status(200).json(productSummary);
  } catch (err: any) {
    console.error('Error in getProductSummaryController:', err.message);
    res.status(500).json({ error: 'Failed to retrieve product analytics' });
  }
}

export async function getSKUPerformanceController(req: Request, res: Response) {
  try {
    const filters = parseFilters(req);
    const page = parseInt(req.query.page as string || '1');
    const limit = parseInt(req.query.limit as string || '10');
    const search = req.query.search as string || '';
    const sortBy = req.query.sortBy as string || 'salesAmount';
    const sortOrder = (req.query.sortOrder as string || 'desc') as 'asc' | 'desc';

    const skuPerformance = await salesService.getSKUPerformance(filters, page, limit, search, sortBy, sortOrder);
    res.status(200).json(skuPerformance);
  } catch (err: any) {
    console.error('Error in getSKUPerformanceController:', err.message);
    res.status(500).json({ error: 'Failed to retrieve SKU performance' });
  }
}

export async function getGeographySummaryController(req: Request, res: Response) {
  try {
    const filters = parseFilters(req);
    const geoSummary = await salesService.getGeographySummary(filters);
    res.status(200).json(geoSummary);
  } catch (err: any) {
    console.error('Error in getGeographySummaryController:', err.message);
    res.status(500).json({ error: 'Failed to retrieve geography analytics' });
  }
}

export async function getFiltersMetadataController(req: Request, res: Response) {
  try {
    const filtersMetadata = await salesService.getFiltersMetadata();
    res.status(200).json(filtersMetadata);
  } catch (err: any) {
    console.error('Error in getFiltersMetadataController:', err.message);
    res.status(500).json({ error: 'Failed to retrieve filter options' });
  }
}
