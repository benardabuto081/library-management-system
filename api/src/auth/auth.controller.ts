import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}
  @Post('auth/register') register(@Body() dto: RegisterDto) { return this.authService.register(dto); }
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('auth/login') login(@Body() dto: LoginDto) { return this.authService.login(dto); }
  @UseGuards(JwtAuthGuard)
  @Get('users/profile') getProfile(@Req() req: any) { return req.user; }
}
