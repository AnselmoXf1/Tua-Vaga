import { SeoHead } from '../components/SeoHead.tsx';

export function PrivacyPolicyPage() {
  return (
    <>
      <SeoHead
        title="Política de Privacidade – Tuavaga.site"
        description="Política de privacidade e tratamento de dados do portal Tuavaga.site em Moçambique."
      />

      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-14 space-y-6">
        <h1 className="font-display text-3xl font-extrabold text-[#12345A] tracking-tight">
          Política de Privacidade
        </h1>
        <p className="text-sm text-[#64748B]">Última actualização: 2026</p>

        <section className="space-y-3 text-sm sm:text-base text-slate-700 leading-relaxed">
          <h2 className="font-display text-lg font-bold text-[#12345A] pt-2">
            1. Acesso público sem recolha de dados pessoais
          </h2>
          <p>
            O Tuavaga.site permite que qualquer visitante consulte vagas de emprego, estágios e oportunidades profissionais em Moçambique sem necessidade de criar conta, iniciar sessão ou submeter documentos pessoais na nossa plataforma.
          </p>

          <h2 className="font-display text-lg font-bold text-[#12345A] pt-2">
            2. Ligações externas de candidatura
          </h2>
          <p>
            Quando o utilizador clica em &ldquo;Candidatar-se agora&rdquo;, é encaminhado para o endereço oficial definido pela instituição recrutadora. A partir desse momento, aplicam-se as políticas de privacidade da respectiva entidade externa.
          </p>

          <h2 className="font-display text-lg font-bold text-[#12345A] pt-2">
            3. Estatísticas anónimas e contactos
          </h2>
          <p>
            Contabilizamos visualizações agregadas e anonimizadas por oportunidade através de identificadores criptográficos temporários de sessão, sem armazenamento de dados identificáveis de visitantes. Os dados enviados voluntariamente através da página de Contactos são usados apenas para responder ao pedido apresentado.
          </p>

          <h2 className="font-display text-lg font-bold text-[#12345A] pt-2">
            4. Cookies administrativos
          </h2>
          <p>
            Utilizamos apenas cookies estritamente necessários e protegidos (HttpOnly) para manter a sessão autenticada da área administrativa privada.
          </p>
        </section>
      </div>
    </>
  );
}
