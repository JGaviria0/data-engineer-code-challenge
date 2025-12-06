import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  FileTypeValidator,
  ParseFilePipeBuilder,
  HttpStatus,
} from '@nestjs/common';
import { IngestionService } from './ingestion.service';
import { FileInterceptor } from '@nestjs/platform-express';

@Controller('ingestion')
export class IngestionController {
  constructor(private readonly ingestionService: IngestionService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  create(
    @UploadedFile()
    file: Express.Multer.File,
  ) {
    const allowedMimeTypes = [
      'text/csv',
      'application/octet-stream',
      'application/vnd.ms-excel',
    ];
    const isValidExtension = file.originalname?.toLowerCase().endsWith('.csv');

    if (!allowedMimeTypes.includes(file.mimetype) || !isValidExtension) {
      return {
        statusCode: HttpStatus.UNSUPPORTED_MEDIA_TYPE,
        message: 'Only CSV files are allowed',
      };
    }
    return this.ingestionService.create(file);
  }
}
