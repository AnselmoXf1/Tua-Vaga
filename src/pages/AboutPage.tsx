import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeoHead } from '../components/SeoHead.tsx';

export function AboutPage() {
  return (
    <>
      <SeoHead
        title="Sobre o Tuavaga.site – Portal de Emprego em Moçambique"
        description="Conhece a missão do Tuavaga.site: centralizar oportunidades profissionais fiáveis em Moçambique com acesso livre e gratuito."
      />

      <div className="bg-[#EAF3FF]/50 border-b border-slate-200">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-14">
          <p className="text-sm font-semibold text-[#1769D2]">Sobre a plataforma</p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-[#12345A] tracking-tight text-balance">
            Centralizamos oportunidades profissionais em Moçambique com clareza e confiança.
          </h1>
          <p className="mt-4 text-base text-[#64748B] max-w-2xl leading-relaxed">
            O Tuavaga.site nasceu para simplificar o acesso a informação fiável sobre vagas de emprego, estágios curriculares e profissionais, bolsas de formação e consultorias em todas as províncias do país.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-14 space-y-14">
        <div className="aspect-[16/9] w-full overflow-hidden rounded-xl border border-slate-200 bg-[#EAF3FF]">
          <img
            src="/src/assets/images/about_maputo_skyline_1796806691069.jpg"
            alt="Vista empresarial da cidade de Maputo, Moçambique"
            className="h-full w-full object-cover"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-slate-200 pt-10">
          <div>
            <span className="font-mono text-xs font-semibold text-[#1769D2]">01.</span>
            <h2 className="mt-2 font-display text-lg font-bold text-[#12345A]">
              Curadoria editorial
            </h2>
            <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
              Todas as oportunidades publicadas passam por verificação editorial antes de ficarem disponíveis, assegurando ligações directas para os canais oficiais de candidatura.
            </p>
          </div>

          <div>
            <span className="font-mono text-xs font-semibold text-[#1769D2]">02.</span>
            <h2 className="mt-2 font-display text-lg font-bold text-[#12345A]">
              Acesso sem barreiras
            </h2>
            <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
              Os candidatos não precisam de criar conta, gerir palavras-passe nem preencher perfis duplicados para consultar e candidatar-se às oportunidades.
            </p>
          </div>

          <div>
            <span className="font-mono text-xs font-semibold text-[#1769D2]">03.</span>
            <h2 className="mt-2 font-display text-lg font-bold text-[#12345A]">
              Abrangência nacional
            </h2>
            <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
              Organizamos oportunidades da Cidade de Maputo ao Niassa e Cabo Delgado, cobrindo sectores públicos, privados, organizações não-governamentais e trabalho remoto.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-[#EAF3FF]/45 p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h3 className="font-display text-xl font-bold text-[#12345A]">
              Explora as vagas disponíveis hoje
            </h3>
            <p className="mt-1 text-sm text-[#64748B]">
              Filtra por província, categoria ou regime de trabalho em poucos segundos.
            </p>
          </div>
          <Link
            to="/vagas"
            className="inline-flex items-center gap-2 rounded-lg bg-[#1769D2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#12345A] transition-colors whitespace-nowrap shrink-0"
          >
            Ver oportunidades
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </>
  );
}
