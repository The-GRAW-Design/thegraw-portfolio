import { WHATSAPP_HREF } from "@/constants/studio";
import type { ServiceId } from "@/types/project";

/** Where the "Solicite sua proposta" buttons lead: the studio's WhatsApp. */
export const PROPOSAL_HREF = WHATSAPP_HREF;

/** The "Como fazemos?", "Metodologia" and "Idealização" texts of a service. */
export type ServiceMethod = readonly [string, string, string];

export type ServiceOffer = {
  id: ServiceId;
  /** Its line in the list. */
  title: string;
  /** Its text under the list. */
  description: string;
  /** Its texts in the rows under the projects, in `METHOD_STEPS` order. */
  method: ServiceMethod;
  /**
   * Type size of its line: the Figma sets "Design de Produto" smaller so it
   * fits the list box; the others share the size of "Marcas".
   */
  size: string;
};

/**
 * The Figma "Services" 2.0 states (Frame 35027, 35073, 35074): the list keeps
 * this order and the selected service turns to Pirata One in its place. Each
 * state has its own text under the list and its own row texts. Marcas,
 * Design de Produto and Embalagens take the places of Branding, Web design
 * and Packpaging.
 */
export const SERVICE_OFFER: readonly ServiceOffer[] = [
  {
    id: "web-design",
    title: "Design de Produto",
    description:
      "Projetamos produtos que unem uso, estética e identidade de marca. Da ideia inicial ao protótipo, cuidamos de cada decisão de forma, material e experiência para criar peças que fazem sentido e se destacam.",
    method: [
      "Projetamos produtos que unem uso, estética e identidade de marca. Da ideia inicial ao protótipo, cuidamos de cada decisão de forma, material e experiência para criar peças que fazem sentido e se destacam.",
      "Seguimos um fluxo que passa por pesquisa, ideação, desenvolvimento de conceito, prototipagem e validação. Cada etapa considera viabilidade de produção, custo e experiência do usuário, reduzindo riscos antes da fabricação.",
      "É o momento de explorar ideias sem limites: referências, formas, materiais e soluções criativas. Selecionamos os caminhos mais promissores e transformamos o conceito escolhido em um direcionamento claro para o desenvolvimento.",
    ],
    size: "text-service-sm lg:text-service",
  },
  {
    id: "packpaging",
    title: "Embalagens",
    description:
      "A embalagem é o primeiro contato físico entre o produto e o consumidor. Desenvolvemos embalagens que protegem, comunicam e geram desejo, unindo estética, funcionalidade e a identidade da marca em cada detalhe.",
    method: [
      "Analisamos o produto, o ponto de venda e o perfil do consumidor para definir formato, materiais e comunicação. Depois, desenvolvemos layouts e testamos com mockups, ajustando cada detalhe antes da produção.",
      "Trabalhamos em etapas: briefing técnico, pesquisa de concorrentes e materiais, criação do conceito, desenvolvimento da arte, mockups e arquivos finais prontos para gráfica, com acompanhamento até a aprovação de prova.",
      "Nesta fase pensamos a experiência completa: como a embalagem se destaca na prateleira, como é aberta e como é lembrada. É onde forma, estrutura e identidade visual se encontram em um conceito único.",
    ],
    size: "text-title-sm lg:text-title",
  },
  {
    id: "branding",
    title: "Marcas",
    description:
      "Construímos marcas com identidade, propósito e consistência. Do posicionamento ao sistema visual completo, criamos uma presença que comunica quem você é, se diferencia no mercado e se mantém coerente em todos os pontos de contato com o público.",
    method: [
      "Partimos de uma imersão no negócio, no público e no mercado. A partir disso, definimos estratégia, conceito e linguagem visual, sempre com a participação do cliente nas decisões, para que a marca final reflita a essência real da empresa.",
      "Nosso processo une pesquisa, estratégia e design em etapas claras: diagnóstico, posicionamento, criação da identidade, aplicações e entrega do brandbook. Cada fase é validada antes da próxima, garantindo segurança e alinhamento ao longo do projeto.",
      "Aqui nasce o conceito. Exploramos referências, territórios visuais e narrativas até encontrar a ideia central que sustenta o logotipo, as cores, a tipografia e todo o universo da marca.",
    ],
    size: "text-title-sm lg:text-title",
  },
];

/**
 * How a service's texts change when another service is picked: the old one
 * blurs out first and only then the new one comes into focus, so the two
 * never show half-faded over each other.
 */
export const SERVICE_TEXT_SWAP = {
  base: "transition-[opacity,filter] ease-power3 motion-reduce:transition-none",
  shown: "opacity-100 blur-[0px] delay-300 duration-600",
  hidden: "pointer-events-none opacity-0 blur-[6px] delay-0 duration-300",
} as const;

export type MethodStep = {
  title: string;
  /**
   * Desktop space around the rule above this row (Figma states: 43 under
   * the first row and 94 over the second, then 50 and 66).
   */
  ruleClassName?: string;
};

/** Figma rows under the projects, a rule between each two. */
export const METHOD_STEPS: readonly MethodStep[] = [
  { title: "Como fazemos?" },
  { title: "Metodologia", ruleClassName: "lg:mt-43 lg:mb-94" },
  { title: "Idealização", ruleClassName: "lg:mt-50 lg:mb-66" },
];

export const SERVICES_PAGE = {
  title: "Serviços",
  defaultService: "branding",
  /** Figma "Project view": the same four slides for every service. */
  slides: ["allce", "grupo-penguin", "conexao-duo", "elle-fanning"],
  projectsLabel: "Projetos",
  methodLabel: "Como fazemos",
} as const;
