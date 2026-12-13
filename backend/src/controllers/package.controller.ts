import { Request, Response } from 'express';
import prisma from '../config/prisma';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { sendSuccess, sendCreated, sendPaginated, sendError } from '../utils/apiResponse';

export function formatPackage(pkg: any) {
  if (!pkg) return pkg;
  const safeParse = (val: any, fallback: any) => {
    if (typeof val === 'string') {
      try {
        return JSON.parse(val);
      } catch {
        return fallback;
      }
    }
    return val ?? fallback;
  };

  return {
    ...pkg,
    images: safeParse(pkg.images, []),
    highlights: safeParse(pkg.highlights, []),
    includes: safeParse(pkg.includes, []),
    excludes: safeParse(pkg.excludes, []),
    itinerary: safeParse(pkg.itinerary, []),
    coordinates: safeParse(pkg.coordinates, null),
  };
}

export const getPackages = asyncHandler(async (req: Request, res: Response) => {
  const {
    page = 1, limit = 12, sort = 'createdAt', order = 'desc',
    search, category, region, minPrice, maxPrice,
  } = req.query as any;

  const where: any = { isActive: true };
  
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { destination: { contains: search } },
      { country: { contains: search } },
      { description: { contains: search } },
    ];
  }
  if (category) where.category = category;
  if (region) where.region = region;
  if (minPrice || maxPrice) {
    where.price = {};
    if (minPrice) where.price.gte = parseFloat(minPrice);
    if (maxPrice) where.price.lte = parseFloat(maxPrice);
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [packages, total] = await Promise.all([
    prisma.travelPackage.findMany({
      where,
      orderBy: { [sort]: order },
      skip,
      take: parseInt(limit),
    }),
    prisma.travelPackage.count({ where }),
  ]);

  sendPaginated(res, packages.map(formatPackage), total, parseInt(page), parseInt(limit));
});

export const getPackageBySlug = asyncHandler(async (req: Request, res: Response) => {
  const slug = req.params.slug as string;
  const pkg = await prisma.travelPackage.findUnique({
    where: { slug },
    include: {
      reviews: {
        include: { user: { select: { name: true, avatar: true } } },
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
      _count: { select: { bookings: true, reviews: true } },
    },
  });

  if (!pkg) {
    sendError(res, 'Package not found', 404);
    return;
  }

  sendSuccess(res, formatPackage(pkg));
});

export const getFeaturedPackages = asyncHandler(async (_req: Request, res: Response) => {
  const packages = await prisma.travelPackage.findMany({
    where: { isFeatured: true, isActive: true },
    take: 8,
    orderBy: { rating: 'desc' },
  });
  sendSuccess(res, packages.map(formatPackage));
});

export const createPackage = asyncHandler(async (req: Request, res: Response) => {
  // Generate slug from title
  const slug = req.body.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') + '-' + Date.now().toString(36);

  const { images, highlights, includes, excludes, itinerary, coordinates, ...rest } = req.body;
  const pkg = await prisma.travelPackage.create({
    data: {
      ...rest,
      slug,
      images: JSON.stringify(images || []),
      highlights: JSON.stringify(highlights || []),
      includes: JSON.stringify(includes || []),
      excludes: JSON.stringify(excludes || []),
      itinerary: JSON.stringify(itinerary || []),
      coordinates: coordinates ? JSON.stringify(coordinates) : null,
    },
  });
  sendCreated(res, pkg, 'Package created successfully');
});

export const updatePackage = asyncHandler(async (req: Request, res: Response) => {
  const { images, highlights, includes, excludes, itinerary, coordinates, ...rest } = req.body;
  const data: any = { ...rest };
  if (images) data.images = JSON.stringify(images);
  if (highlights) data.highlights = JSON.stringify(highlights);
  if (includes) data.includes = JSON.stringify(includes);
  if (excludes) data.excludes = JSON.stringify(excludes);
  if (itinerary) data.itinerary = JSON.stringify(itinerary);
  if (coordinates !== undefined) data.coordinates = coordinates ? JSON.stringify(coordinates) : null;

  const pkg = await prisma.travelPackage.update({
    where: { id: req.params.id as string },
    data,
  });
  sendSuccess(res, pkg, 'Package updated successfully');
});

export const deletePackage = asyncHandler(async (req: Request, res: Response) => {
  await prisma.travelPackage.update({
    where: { id: req.params.id as string },
    data: { isActive: false },
  });
  sendSuccess(res, null, 'Package deleted successfully');
});

export const getPackageById = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const pkg = await prisma.travelPackage.findUnique({
    where: { id },
    include: {
      reviews: {
        include: { user: { select: { name: true, avatar: true } } },
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
    },
  });

  if (!pkg) {
    sendError(res, 'Package not found', 404);
    return;
  }

  sendSuccess(res, formatPackage(pkg));
});
