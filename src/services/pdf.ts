import * as MailComposer from 'expo-mail-composer';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Linking } from 'react-native';

export const createPdf = async (html: string) => {
  const result = await Print.printToFileAsync({ html });
  return result.uri;
};

export const sharePdf = async (uri: string) => {
  const available = await Sharing.isAvailableAsync();
  if (available) {
    await Sharing.shareAsync(uri);
  }
};

export const shareOnWhatsApp = async (phone: string, text: string, uri: string) => {
  await sharePdf(uri);
  const url = `whatsapp://send?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(text)}`;
  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
  }
};

export const sendEmail = async (to: string, subject: string, body: string, attachment: string) => {
  const isAvailable = await MailComposer.isAvailableAsync();
  if (!isAvailable) return;
  await MailComposer.composeAsync({
    recipients: to ? [to] : [],
    subject,
    body,
    attachments: [attachment],
  });
};
