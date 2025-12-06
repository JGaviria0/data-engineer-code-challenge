import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { TripsService } from './trips.service';
import { BoundingBoxDTO } from './dto/boundig-box.dto';

@Controller('trips')
export class TripsController {
  constructor(private readonly tripsService: TripsService) {}

  @Get('/regions/list')
  getRegions() {
    return this.tripsService.getDistinctRegions();
  }

  @Get('/:region')
  findAll(@Param('region') region: string) {
    return this.tripsService.findTripsByRegion(region);
  }

  @Get('/weekAverage/bounding-box')
  findByBoundingBox(@Body() boundingBox: BoundingBoxDTO) {
    return this.tripsService.findTripsByBoundingBox(boundingBox);
  }

  @Post('/weekAverage')
  findByRegion(@Body() boundingBox: BoundingBoxDTO) {
    return this.tripsService.findWeekAverageTrips(boundingBox);
  }
}
