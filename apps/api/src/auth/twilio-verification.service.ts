import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import twilio from 'twilio';

@Injectable()
export class TwilioVerificationService {
  private readonly client: ReturnType<typeof twilio> | null;
  private readonly serviceSid: string | null;

  constructor(config: ConfigService) {
    const accountSid = config.get<string>('TWILIO_ACCOUNT_SID');
    const authToken = config.get<string>('TWILIO_AUTH_TOKEN');
    this.serviceSid = config.get<string>('TWILIO_VERIFY_SERVICE_SID') ?? null;
    this.client = accountSid && authToken ? twilio(accountSid, authToken) : null;
  }

  async start(phoneNumber: string): Promise<void> {
    const { client, serviceSid } = this.requireConfiguration();
    await client.verify.v2.services(serviceSid).verifications.create({
      to: phoneNumber,
      channel: 'sms',
    });
  }

  async check(phoneNumber: string, code: string): Promise<boolean> {
    const { client, serviceSid } = this.requireConfiguration();
    const verification = await client.verify.v2
      .services(serviceSid)
      .verificationChecks.create({ to: phoneNumber, code });
    return verification.status === 'approved';
  }

  private requireConfiguration(): {
    client: NonNullable<TwilioVerificationService['client']>;
    serviceSid: string;
  } {
    if (!this.client || !this.serviceSid) {
      throw new ServiceUnavailableException(
        'Phone verification is not configured. Set the Twilio credentials and Verify service ID.',
      );
    }

    return { client: this.client, serviceSid: this.serviceSid };
  }
}
