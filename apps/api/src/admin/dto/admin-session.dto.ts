import { IsString, MinLength } from "class-validator";

export class AdminSessionDto {
  @IsString()
  @MinLength(1)
  secret!: string;
}
