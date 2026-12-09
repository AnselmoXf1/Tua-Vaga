import { SeoHead } from '../components/SeoHead.tsx';

export function TermsPage() {
  return (
    <>
      <SeoHead
        title="Termos de Utilização – Tuavaga.site"
        description="Termos e condições de utilização do portal Tuavaga.site."
      />

      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-14 space-y-6">
        <h1 className="font-display text-3xl font-extrabold text-[#12345A] tracking-tight">
          Termos de Utilização
        </h1>
        <p className="text-sm text-[#64748B]">Última actualização: 2026</p>

        <section className="space-y-3 text-sm sm:text-base text-slate-700 leading-relaxed">
          <h2 className="font-display text-lg font-bold text-[#12345A] pt-2">
            1. Natureza do serviço
          </h2>
          <p>
            O Tuavaga.site actua exclusivamente como portal digital de divulgação de oportunidades profissionais em Moçambique. Não cobramos qualquer taxa aos candidatos para consultar oportunidades ou aceder às ligações de candidatura.
          </p>

          <h2 className="font-display text-lg font-bold text-[#12345A] pt-2">
            2. Responsabilidade pelas candidaturas
          </h2>
          <p>
            Os processos de recrutamento, avaliação curricular, entrevistas e contratação são conduzidos integralmente pelas instituições empregadoras anunciantes através dos seus canais oficiais.
          </p>

          <h2 className="font-display text-lg font-bold text-[#12345A] pt-2">
            3. Prazo e encerramento de vagas
          </h2>
          <p>
            As oportunidades publicadas apresentam a respectiva data limite quando aplicável. Vagas encerradas pela administração ou com prazo expirado não disponibilizam o botão de candidatura externa.
          </p>

          <h2 className="font-display text-lg font-bold text-[#12345A] pt-2">
            4. Utilização adequada
          </h2>
          <p>
            Não é permitida a recolha automatizada abusiva de conteúdos ou qualquer tentativa de acesso não autorizado às rotas administrativas da plataforma.
          </p>
        </section>
      </div>
    </>
  );
}
