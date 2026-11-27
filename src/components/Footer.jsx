import { FaFacebookF, FaInstagram, FaTiktok, FaWhatsapp } from 'react-icons/fa'
import nequiImg from '../assets/Nequi.png'
import sistecreditoImg from '../assets/sistecredito-logo.png'
import mastercardImg from '../assets/mastecard.png'
import visaImg from '../assets/visa.png'
import addiImg from '../assets/addi-logo.png'

const SOCIAL_LINKS = {
  instagram: '',
  facebook: '',
  tiktok: '',
}

const payments = [
  { src: nequiImg, alt: 'Nequi' },
  { src: sistecreditoImg, alt: 'Sistecrédito' },
  { src: mastercardImg, alt: 'Mastercard' },
  { src: visaImg, alt: 'Visa' },
  { src: addiImg, alt: 'Addi' },
]

function Footer() {
  const redes = [
    { nombre: 'Facebook', href: SOCIAL_LINKS.facebook, icono: FaFacebookF },
    { nombre: 'Instagram', href: SOCIAL_LINKS.instagram, icono: FaInstagram },
    { nombre: 'TikTok', href: SOCIAL_LINKS.tiktok, icono: FaTiktok },
  ].filter((red) => typeof red.href === 'string' && /^https?:\/\//i.test(red.href.trim()))

  return (
    <footer className="mt-8 border-t border-black/[0.06] bg-ink text-white">
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-8 px-4 py-16 sm:px-6 md:grid-cols-3 lg:px-10 xl:px-12 2xl:max-w-[1600px]">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-gold">Contacto</p>
          <a
            href="https://wa.me/573022815927"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 text-sm font-light text-white/80 transition-colors duration-300 hover:text-gold"
          >
            <FaWhatsapp />
            +57 302 2815927
          </a>
          <p className="mt-3 text-sm font-light text-white/60">Lunes a sábado, 9 am – 7 pm</p>
        </div>

        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-gold">Formas de pago</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {payments.map(pay => (
              <span
                key={pay.alt}
                className="flex h-8 items-center justify-center rounded-md bg-white/95 px-2.5 opacity-90 shadow-xs transition-opacity hover:opacity-100"
              >
                <img
                  src={pay.src}
                  alt={pay.alt}
                  className="h-4 w-auto max-w-[70px] object-contain mix-blend-multiply"
                />
              </span>
            ))}
          </div>
          <p className="mt-3 text-xs text-neutral-400">Sistema de separado</p>
        </div>

        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-gold">Puntos físicos</p>
          <p className="mt-4 text-sm font-light leading-relaxed text-white/75">
            Calle 76 # 7P-14 Alfonso López, 3ra etapa, Cali
          </p>
          <p className="mt-3 text-sm font-light leading-relaxed text-white/75">
            Calle 13 # 43A-29, Barrio Panamericano, junto a La Sevillana
          </p>
          {redes.length > 0 && (
            <>
              <p className="mt-8 text-[11px] uppercase tracking-[0.22em] text-gold">Síguenos</p>
              <div className="mt-3 flex gap-4 text-sm text-white/80">
                {redes.map((red) => {
                  const Icono = red.icono
                  return (
                    <a
                      key={red.nombre}
                      href={red.href.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={red.nombre}
                      className="transition-colors duration-300 hover:text-gold"
                    >
                      <Icono />
                    </a>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="border-t border-white/10 py-5 text-center text-[11px] uppercase tracking-[0.18em] text-white/40">
        © {new Date().getFullYear()} CALZAORO
      </div>

      <a
        href="https://wa.me/573022815927"
        target="_blank"
        rel="noopener noreferrer"
        className="group fixed bottom-4 right-4 z-50 flex items-center sm:bottom-6 sm:right-6"
        aria-label="WhatsApp"
      >
        <span className="pointer-events-none mr-3 hidden translate-x-1 bg-ink px-3 py-1.5 text-[11px] uppercase tracking-[0.16em] text-white opacity-0 shadow-soft transition-all duration-300 ease-out group-hover:translate-x-0 group-hover:opacity-100 sm:inline">
          Escríbenos
        </span>
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1f3d2b] text-white shadow-soft transition-all duration-300 ease-out group-hover:bg-[#163024] sm:h-14 sm:w-14">
          <FaWhatsapp className="text-xl sm:text-2xl" />
        </span>
      </a>
    </footer>
  )
}

export default Footer