import {
  BadgePercent, CalendarDays, Camera, Globe, Heart, Link, Mail,
  MapPin, MessageCircle, Music2, Phone, ShoppingBag, Star,
} from "lucide-react";
import {
  SiBluesky, SiDiscord, SiFacebook, SiGithub, SiInstagram, SiKick, SiLine, SiLinkedin,
  SiMastodon, SiMessenger, SiPatreon, SiPinterest, SiReddit, SiSignal, SiSnapchat,
  SiSpotify, SiTelegram, SiThreads, SiTiktok, SiTwitch, SiVimeo, SiWechat, SiWhatsapp, SiX, SiYoutube,
} from "react-icons/si";

export const iconosRedes = [
  { id: "whatsapp", nombre: "WhatsApp", Icono: SiWhatsapp },
  { id: "instagram", nombre: "Instagram", Icono: SiInstagram },
  { id: "tiktok", nombre: "TikTok", Icono: SiTiktok },
  { id: "facebook", nombre: "Facebook", Icono: SiFacebook },
  { id: "youtube", nombre: "YouTube", Icono: SiYoutube },
  { id: "telegram", nombre: "Telegram", Icono: SiTelegram },
  { id: "linkedin", nombre: "LinkedIn", Icono: SiLinkedin },
  { id: "discord", nombre: "Discord", Icono: SiDiscord },
  { id: "twitch", nombre: "Twitch", Icono: SiTwitch },
  { id: "pinterest", nombre: "Pinterest", Icono: SiPinterest },
  { id: "snapchat", nombre: "Snapchat", Icono: SiSnapchat },
  { id: "x", nombre: "X", Icono: SiX },
  { id: "threads", nombre: "Threads", Icono: SiThreads },
  { id: "reddit", nombre: "Reddit", Icono: SiReddit },
  { id: "spotify", nombre: "Spotify", Icono: SiSpotify },
  { id: "github", nombre: "GitHub", Icono: SiGithub },
  { id: "messenger", nombre: "Messenger", Icono: SiMessenger },
  { id: "bluesky", nombre: "Bluesky", Icono: SiBluesky },
  { id: "mastodon", nombre: "Mastodon", Icono: SiMastodon },
  { id: "signal", nombre: "Signal", Icono: SiSignal },
  { id: "wechat", nombre: "WeChat", Icono: SiWechat },
  { id: "vimeo", nombre: "Vimeo", Icono: SiVimeo },
  { id: "patreon", nombre: "Patreon", Icono: SiPatreon },
  { id: "kick", nombre: "Kick", Icono: SiKick },
  { id: "line", nombre: "LINE", Icono: SiLine },
] as const;

export const iconosGenerales = [
  { id: "chat", nombre: "Chat", Icono: MessageCircle },
  { id: "camara", nombre: "Cámara", Icono: Camera },
  { id: "musica", nombre: "Música", Icono: Music2 },
  { id: "web", nombre: "Web", Icono: Globe },
  { id: "mapa", nombre: "Ubicación", Icono: MapPin },
  { id: "enlace", nombre: "Enlace", Icono: Link },
  { id: "correo", nombre: "Correo", Icono: Mail },
  { id: "telefono", nombre: "Teléfono", Icono: Phone },
  { id: "tienda", nombre: "Tienda", Icono: ShoppingBag },
  { id: "agenda", nombre: "Calendario", Icono: CalendarDays },
  { id: "oferta", nombre: "Ofertas", Icono: BadgePercent },
  { id: "estrella", nombre: "Estrella", Icono: Star },
  { id: "corazon", nombre: "Corazón", Icono: Heart },
] as const;


export function obtenerIconoPerfil(id?: string) {
  return iconosRedes.find((icono) => icono.id === id)
    ?? iconosGenerales.find((icono) => icono.id === id)
    ?? { id: "web", nombre: "Web", Icono: Globe };
}
