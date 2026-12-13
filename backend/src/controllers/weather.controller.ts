import { Request, Response } from 'express';
import { WeatherService } from '../services/weather.service';
import { asyncHandler } from '../middleware/errorHandler';
import { sendSuccess } from '../utils/apiResponse';

export const getCurrentWeather = asyncHandler(async (req: Request, res: Response) => {
  const weather = await WeatherService.getCurrentWeather(req.params.city as string);
  sendSuccess(res, weather);
});

export const getForecast = asyncHandler(async (req: Request, res: Response) => {
  const forecast = await WeatherService.getForecast(req.params.city as string);
  sendSuccess(res, forecast);
});
