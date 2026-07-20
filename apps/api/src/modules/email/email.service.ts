import { Injectable, Logger } from "@nestjs/common";

type EmailInput = {
  to: string;
  subject: string;
  text: string;
};

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  async send(input: EmailInput) {
    this.logger.log(`Email queued to ${input.to}: ${input.subject}`);
    this.logger.debug(input.text);

    return {
      to: input.to,
      subject: input.subject,
      provider: "local-log"
    };
  }

  async sendInvitation(input: { to: string; name: string; acceptUrl: string }) {
    return this.send({
      to: input.to,
      subject: "Convite para acessar o CORA ERP",
      text: `Ola ${input.name}, acesse ${input.acceptUrl} para aceitar o convite.`
    });
  }

  async sendPasswordRecovery(input: { to: string; resetUrl: string }) {
    return this.send({
      to: input.to,
      subject: "Recuperacao de acesso do CORA ERP",
      text: `Acesse ${input.resetUrl} para redefinir sua senha.`
    });
  }
}
