import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class StartOtpDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  phoneNumber!: string;
}
