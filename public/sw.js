// Menangani ketukan pada notifikasi pesanan admin
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/admin/transactions';
  event.waitUntil(self.clients.openWindow(url));
});
