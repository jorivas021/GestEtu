// Intégration des API natives du navigateur (photo, partage, notifications, vibration)

export async function reduirePhoto(fichier, largeurMax = 400) {
  const bitmap = await createImageBitmap(fichier);
  const ratio = Math.min(1, largeurMax / bitmap.width);
  const largeur = Math.max(1, Math.round(bitmap.width * ratio));
  const hauteur = Math.max(1, Math.round(bitmap.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = largeur;
  canvas.height = hauteur;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, largeur, hauteur);
  if (typeof bitmap.close === 'function') bitmap.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Compression de la photo impossible.'));
      },
      'image/jpeg',
      0.8,
    );
  });
}

export async function partager(texte) {
  if (navigator.share) {
    await navigator.share({ title: 'GestÉtu', text: texte });
    return 'partage';
  }
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(texte);
    return 'copie';
  }
  return 'indisponible';
}

export async function notifier(message) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const options = { body: message, icon: 'icons/icon-192.png' };
  const reg = await navigator.serviceWorker?.getRegistration?.();
  if (reg?.showNotification) {
    await reg.showNotification('GestÉtu', options);
  } else {
    new Notification('GestÉtu', options);
  }
}

export function vibrer(ms = 80) {
  if (typeof navigator.vibrate === 'function') {
    navigator.vibrate(ms);
  }
}
