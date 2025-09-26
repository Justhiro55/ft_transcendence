export interface MessageRepository {
	sendNotification(recipientIds: number[], content: string, systemAccountId: number, jwt: string): Promise<boolean>;
}