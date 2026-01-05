// Service Worker pour PWA
const CACHE_NAME = 'alex-lusombo-portfolio-v1';
const urlsToCache = [
    '/',
    '/index.html',
    '/css/style.css',
    '/css/dark.css',
    '/js/main.js',
    '/js/chatbot.js',
    '/js/theme.js',
    '/js/form.js',
    '/js/pwa.js',
    '/manifest.json',
    'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Poppins:wght@400;500;600;700&display=swap',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
    'https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/email.min.js'
];

// Installation du Service Worker
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('Cache ouvert');
                return cache.addAll(urlsToCache);
            })
            .then(() => self.skipWaiting())
    );
});

// Activation du Service Worker
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('Suppression de l\'ancien cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// Stratégie de mise en cache: Cache First, puis réseau
self.addEventListener('fetch', event => {
    // Ignorer les requêtes non-GET
    if (event.request.method !== 'GET') return;
    
    // Ignorer les requêtes vers EmailJS et autres services externes
    if (event.request.url.includes('emailjs') || 
        event.request.url.includes('google-analytics') ||
        event.request.url.includes('facebook') ||
        event.request.url.includes('twitter')) {
        return;
    }
    
    event.respondWith(
        caches.match(event.request)
            .then(response => {
                // Retourner la réponse en cache si disponible
                if (response) {
                    return response;
                }
                
                // Sinon, récupérer depuis le réseau
                return fetch(event.request)
                    .then(response => {
                        // Vérifier si la réponse est valide
                        if (!response || response.status !== 200 || response.type !== 'basic') {
                            return response;
                        }
                        
                        // Mettre en cache la réponse pour une utilisation future
                        const responseToCache = response.clone();
                        caches.open(CACHE_NAME)
                            .then(cache => {
                                cache.put(event.request, responseToCache);
                            });
                        
                        return response;
                    })
                    .catch(() => {
                        // En cas d'erreur réseau, retourner une page hors ligne personnalisée
                        if (event.request.url.includes('.html')) {
                            return caches.match('/index.html');
                        }
                        
                        // Pour les autres ressources, retourner une réponse de secours
                        return new Response('Ressource non disponible hors ligne', {
                            status: 408,
                            headers: { 'Content-Type': 'text/plain' }
                        });
                    });
            })
    );
});

// Gestion des messages depuis l'application
self.addEventListener('message', event => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});