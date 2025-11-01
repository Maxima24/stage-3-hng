import { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';

// Log levels
export enum LogLevel {
  ERROR = 'ERROR',
  WARN = 'WARN',
  INFO = 'INFO',
  DEBUG = 'DEBUG',
}

// Logger configuration
interface LoggerConfig {
  logToFile?: boolean;
  logDir?: string;
  logFileName?: string;
  includeTimestamp?: boolean;
  minLevel?: LogLevel;
}

// Color codes for console output
const colors = {
  ERROR: '\x1b[31m', // Red
  WARN: '\x1b[33m',  // Yellow
  INFO: '\x1b[36m',  // Cyan
  DEBUG: '\x1b[35m', // Magenta
  RESET: '\x1b[0m',
};

class Logger {
  static requestLogger(): any {
    throw new Error("Method not implemented.");
  }
  private config: Required<LoggerConfig>;
  private logLevels = [LogLevel.ERROR, LogLevel.WARN, LogLevel.INFO, LogLevel.DEBUG];

  constructor(config: LoggerConfig = {}) {
    this.config = {
      logToFile: config.logToFile ?? false,
      logDir: config.logDir ?? './logs',
      logFileName: config.logFileName ?? 'app.log',
      includeTimestamp: config.includeTimestamp ?? true,
      minLevel: config.minLevel ?? LogLevel.INFO,
    };

    if (this.config.logToFile) {
      this.ensureLogDirectory();
    }
  }

  private ensureLogDirectory(): void {
    if (!fs.existsSync(this.config.logDir)) {
      fs.mkdirSync(this.config.logDir, { recursive: true });
    }
  }

  private shouldLog(level: LogLevel): boolean {
    const currentLevelIndex = this.logLevels.indexOf(level);
    const minLevelIndex = this.logLevels.indexOf(this.config.minLevel);
    return currentLevelIndex <= minLevelIndex;
  }

  private formatMessage(level: LogLevel, message: string, meta?: any): string {
    const timestamp = this.config.includeTimestamp
      ? `[${new Date().toISOString()}]`
      : '';
    const metaStr = meta ? ` ${JSON.stringify(meta)}` : '';
    return `${timestamp} [${level}] ${message}${metaStr}`;
  }

  private writeToFile(formattedMessage: string): void {
    if (this.config.logToFile) {
      const logPath = path.join(this.config.logDir, this.config.logFileName);
      fs.appendFileSync(logPath, formattedMessage + '\n', 'utf8');
    }
  }

  private log(level: LogLevel, message: string, meta?: any): void {
    if (!this.shouldLog(level)) return;

    const formattedMessage = this.formatMessage(level, message, meta);
    
    // Console output with colors
    console.log(`${colors[level]}${formattedMessage}${colors.RESET}`);

    // File output without colors
    this.writeToFile(formattedMessage);
  }

  error(message: string, meta?: any): void {
    this.log(LogLevel.ERROR, message, meta);
  }

  warn(message: string, meta?: any): void {
    this.log(LogLevel.WARN, message, meta);
  }

  info(message: string, meta?: any): void {
    this.log(LogLevel.INFO, message, meta);
  }

  debug(message: string, meta?: any): void {
    this.log(LogLevel.DEBUG, message, meta);
  }

  // Express middleware for request logging
  requestLogger() {
    return (req: Request, res: Response, next: NextFunction): void => {
      const start = Date.now();

      // Log when response finishes
      res.on('finish', () => {
        const duration = Date.now() - start;
        const message = `${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`;
        
        if (res.statusCode >= 500) {
          this.error(message);
        } else if (res.statusCode >= 400) {
          this.warn(message);
        } else {
          this.info(message);
        }
      });

      next();
    };
  }

  // Express error handler middleware
  errorHandler() {
    return (err: Error, req: Request, res: Response, next: NextFunction): void => {
      this.error(`${err.name}: ${err.message}`, {
        stack: err.stack,
        url: req.originalUrl,
        method: req.method,
      });

      res.status(500).json({
        error: 'Internal Server Error',
        message: process.env.NODE_ENV === 'development' ? err.message : undefined,
      });
    };
  }
}

// Export singleton instance with default config
export const logger = new Logger({
  logToFile: process.env.NODE_ENV === 'production',
  minLevel: process.env.NODE_ENV === 'production' ? LogLevel.INFO : LogLevel.DEBUG,
});

// Export class for custom instances
export default Logger;