import { useRef, useState, type CSSProperties } from 'react';
import { HidingCat } from '../components/HidingCat';
import { SectionEdge } from '../components/SectionEdge';
import { ZelligeLines } from '../components/ZelligeLines';
import { certificates, groups, type Certificate, type CertificateGroup } from '../content/certificates';
import { useWalk, walkPosition } from '../lib/hooks';
import { getLocale, publicFile, t } from '../lib/i18n';
import { certificateImage } from '../lib/images';
import { isImmersive, scrollToY } from '../lib/scroll';

/** How crooked each paper lands on the pile. */
const tilts = [-4, 3.5, -2, 5, -5.5, 2];
const groupNames = Object.entries(groups) as Array<[CertificateGroup, (typeof groups)['web']]>;
const inOrder = groupNames.toSorted(([a], [b]) => firstOf(a) - firstOf(b));

function firstOf(group: CertificateGroup): number {
  return certificates.findIndex((certificate) => certificate.group === group);
}

function monthOf(date: string): string {
  return new Intl.DateTimeFormat(getLocale() === 'fr' ? 'fr-FR' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(date));
}

/** Stands in for a certificate that is earned but still in the post. */
function Envelope({ from }: { from: string }) {
  return (
    <svg className="envelope" viewBox="0 0 1280 905">
      <path d="M0 0H1280V905H0Z" fill="#e8c79c" />
      <path d="M0 905 520 430H760L1280 905Z" fill="#dcb583" />
      <path d="M0 0H1280L700 505Q640 552 580 505Z" fill="#f0d5af" />
      <path d="M0 0 580 505Q640 552 700 505L1280 0" fill="none" stroke="#b98a55" strokeWidth="5" />
      <text x="70" y="835" fill="#4a160c" fontSize="54" fontFamily="var(--font-display)">{from} → {t({ en: 'Meknes', fr: 'Meknès' })}</text>
      {/* The postmark is a paw. */}
      <g transform="translate(1050 730) rotate(-12)" fill="none" stroke="#93402d" strokeWidth="7">
        <circle r="112" />
        <circle r="92" strokeWidth="3" />
        <g fill="#93402d" stroke="none">
          <ellipse cy="22" rx="34" ry="28" />
          {[[-42, -10], [-16, -36], [16, -36], [42, -10]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="14.5" />)}
        </g>
      </g>
    </svg>
  );
}

function Paper({ certificate, index, state }: { certificate: Certificate; index: number; state: 'waiting' | 'top' | 'under' }) {
  return (
    <div className={`paper is-${state}`} style={{ '--tilt': `${tilts[index % tilts.length]}deg` } as CSSProperties}>
      {certificate.date ? (
        <img src={certificateImage(certificate.id)} width="1280" height="905" alt="" loading="lazy" decoding="async" />
      ) : (
        <Envelope from={certificate.issuer} />
      )}
    </div>
  );
}

export function Certificates() {
  const walk = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  /** Set while the page scrolls to a chosen certificate, so the ones it passes do not take over. */
  const chosen = useRef({ index: -1, until: 0 });

  useWalk(walk, (progress) => {
    const index = Math.min(certificates.length - 1, Math.floor(progress * certificates.length));
    if (index === chosen.current.index) chosen.current.until = 0;
    if (index !== active && performance.now() > chosen.current.until) setActive(index);
  });

  const goTo = (index: number) => {
    if (index === active) return;
    setActive(index);
    chosen.current = { index, until: performance.now() + 1600 };
    if (isImmersive() && walk.current) scrollToY(walkPosition(walk.current, (index + 0.5) / certificates.length));
  };

  return (
    <section id="certificates" className="certificates" data-tone="dark" data-plate="var(--zellige)">
      <SectionEdge shape="arcade" />
      <ZelligeLines className="certificates__tiles" />
      <div ref={walk} className="certificates__walk" style={{ '--count': certificates.length } as CSSProperties}>
        <div className="view certificates__view">
          <h2 className="certificates__title">{t({ en: 'Certificates', fr: 'Certificats' })}</h2>
          <p className="certificates__groups">
            {inOrder.map(([group, name]) => (
              <button key={group} type="button" onClick={() => goTo(firstOf(group))} aria-pressed={certificates[active].group === group}>
                {t(name)}
              </button>
            ))}
          </p>

          <ol className="certificates__list" style={{ '--active': active } as CSSProperties}>
            {certificates.map((certificate, i) => (
              <li
                key={certificate.id}
                className={i === active ? 'is-active' : i > active ? 'is-next' : ''}
                style={{ '--i': i, '--fade': Math.max(0, 1 - Math.abs(i - active) * 0.27), '--chars': certificate.title.length } as CSSProperties}
                onFocus={() => goTo(i)}
              >
                <h3>
                  <button type="button" onClick={() => goTo(i)} aria-current={i === active ? 'true' : undefined}>
                    {certificate.title}
                  </button>
                </h3>
                <div className="certificates__more">
                  {certificate.date ? (
                    <>
                      <p>{certificate.issuer}, {monthOf(certificate.date)}</p>
                      <a className="link" href={publicFile(`certificates/${certificate.id}.pdf`)} target="_blank" rel="noreferrer">
                        {t({ en: 'Open the PDF', fr: 'Ouvrir le PDF' })}
                        <span className="sr-only">: {certificate.title}</span>
                      </a>
                    </>
                  ) : (
                    <p>{certificate.issuer}. {t({ en: 'Earned. The paper is still in the post.', fr: 'Obtenu. Le papier est encore en route.' })}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>

          <div className="pile">
            <HidingCat className="cat--pile" />
            <div className="pile__papers" aria-hidden="true">
              {certificates.map((certificate, i) => (
                <Paper key={certificate.id} certificate={certificate} index={i} state={i > active ? 'waiting' : i === active ? 'top' : 'under'} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
