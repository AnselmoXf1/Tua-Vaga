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

          <h2 className="font-display text-lg font-bold text-[#12345A] pt-2">
            5. Cookies de análise e publicidade
          </h2>
          <p>
            Com o teu consentimento, utilizamos o Google Analytics 4 (via Google Tag Manager) para recolher dados anónimos e agregados sobre a utilização do site — páginas visitadas, eventos de interacção e fonte do tráfego. Nenhum dado pessoal identificável é partilhado.
          </p>
          <p>
            Podes aceitar ou recusar estes cookies no banner que aparece na primeira visita. A tua escolha é guardada localmente no teu browser e podes alterá-la a qualquer momento ao limpar os dados de navegação.
          </p>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <p className="font-semibold text-[#12345A] mb-2">Cookies utilizados:</p>
            <table className="w-full text-xs text-slate-600">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left pb-1 font-semibold">Cookie</th>
                  <th className="text-left pb-1 font-semibold">Origem</th>
                  <th className="text-left pb-1 font-semibold">Finalidade</th>
                  <th className="text-left pb-1 font-semibold">Duração</th>
                </tr>
              </thead>
              <tbody className="space-y-1">
                <tr className="border-b border-slate-100">
                  <td className="py-1 font-mono">auth_token</td>
                  <td className="py-1">Tuavaga (backend)</td>
                  <td className="py-1">Sessão do administrador</td>
                  <td className="py-1">Sessão</td>
                </tr>
                <tr className="border-b border-slate-100">
                  <td className="py-1 font-mono">_ga, _gid</td>
                  <td className="py-1">Google Analytics</td>
                  <td className="py-1">Estatísticas de utilização (anónimas)</td>
                  <td className="py-1">2 anos / 24h</td>
                </tr>
                <tr>
                  <td className="py-1 font-mono">tuavaga_consent</td>
                  <td className="py-1">Tuavaga (frontend)</td>
                  <td className="py-1">Guardar a tua preferência de cookies</td>
                  <td className="py-1">Indefinida</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h2 className="font-display text-lg font-bold text-[#12345A] pt-2">
            6. Os teus direitos
          </h2>
          <p>
            Tens o direito de aceder, corrigir ou eliminar os dados que nos forneceste voluntariamente (mensagens de contacto). Para exercer esses direitos, contacta-nos em{' '}
            <a href="mailto:Info.bluevisionsolutions@gmail.com" className="text-[#1769D2] hover:underline">
              Info.bluevisionsolutions@gmail.com
            </a>.
          </p>
        </section>
      </div>
    </>
  );
}
