const WHATSAPP_NUMBER = '2250759268945';

export function getWhatsAppMessage(hour = new Date().getHours()) {
  if (hour >= 5 && hour < 12) {
    return 'Bonjour ! 👋 Je viens de visiter votre portfolio et je souhaiterais obtenir quelques informations sur vos services. Pouvez-vous m’en dire davantage ?';
  }
  if (hour >= 12 && hour < 18) {
    return 'Bon après-midi ! 😊 Je découvre votre portfolio et je suis intéressé(e) par vos réalisations et vos services. J’aimerais échanger avec vous.';
  }
  if (hour >= 18 && hour < 22) {
    return 'Bonsoir ! 🌙 Je viens de découvrir votre portfolio et j’aimerais discuter avec vous d’un éventuel projet. Êtes-vous disponible ?';
  }
  return 'Bonsoir ! 👋 Je visite votre portfolio et je souhaiterais vous contacter pour obtenir des renseignements. Je vous laisse mon message et vous pourrez me répondre lorsque vous serez disponible.';
}

export default function WhatsAppButton() {
  const message = getWhatsAppMessage();
  const href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  return (
    <div className="whatsapp-float">
      <span className="whatsapp-tooltip" role="tooltip">
        Besoin d&apos;aide ? Discutons sur WhatsApp !
      </span>
      <a
        className="whatsapp-button"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contacter MALAN ABOYA FRÉDÉRIC sur WhatsApp"
      >
        <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
          <path
            fill="currentColor"
            d="M16.04 3C8.86 3 3.02 8.82 3 15.98c0 2.28.59 4.51 1.72 6.47L3 29l6.71-1.76a13.04 13.04 0 0 0 6.31 1.61h.01C23.2 28.85 29.04 23.03 29.06 15.87A12.93 12.93 0 0 0 25.24 6.72 13.02 13.02 0 0 0 16.04 3Zm0 23.75h-.01a10.8 10.8 0 0 1-5.51-1.51l-.39-.23-3.98 1.04 1.06-3.88-.25-.4a10.74 10.74 0 0 1-1.65-5.77C5.33 9.98 10.14 5.2 16.05 5.2c2.86 0 5.54 1.11 7.56 3.13a10.6 10.6 0 0 1 3.15 7.56c-.01 5.91-4.82 10.86-10.72 10.86Zm5.88-8.13c-.32-.16-1.9-.93-2.19-1.04-.29-.11-.51-.16-.72.16-.21.32-.82 1.04-1.01 1.25-.19.21-.37.24-.69.08-.32-.16-1.36-.5-2.59-1.59-.96-.85-1.61-1.91-1.8-2.23-.19-.32-.02-.49.14-.65.15-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.72-1.73-.99-2.37-.26-.62-.53-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.66 0 1.57 1.15 3.09 1.31 3.3.16.21 2.26 3.45 5.48 4.84.77.33 1.36.53 1.83.68.77.24 1.47.21 2.02.13.62-.09 1.9-.77 2.17-1.52.27-.75.27-1.39.19-1.52-.08-.13-.29-.21-.61-.37Z"
          />
        </svg>
      </a>
    </div>
  );
}
