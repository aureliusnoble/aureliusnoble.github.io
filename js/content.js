/**
 * Website Content
 * Edit your bio, CV link, working papers, workshops, and contact links here.
 */
window.SITE_CONTENT = {
  about: {
    image: 'assets/images/headshot.png',
    imageAlt: 'Aurelius Noble',
    cvPdf: 'cv/CV - Aurelius Noble - January 2024.pdf',
    paragraphs: [
      'I am Research Lead at <a href="https://www.transkribus.org/" target="_blank" rel="noopener noreferrer">Transkribus</a>, where I integrate and evaluate deep learning architectures for historical document transcription and structured data extraction. Alongside this, I serve as Technical Lead on a <a href="https://www.lse.ac.uk/lse-academic-awarded-ukri-fellowship-to-unlock-handwritten-wills-with-ai" target="_blank" rel="noopener noreferrer">UKRI Turing Innovation Fellowship</a> project headed by Prof. Neil Cummins at the LSE, building automated pipelines to turn archival records into large-scale economic datasets and evaluating how model errors propagate into downstream econometric estimates. I am also Technical Lead for Computer Vision on <a href="https://www.linkedin.com/posts/nemo-project-language-modules-development-a6946134a_eudefence-hlt-defence-activity-7292109578576490496-a-QA" target="_blank" rel="noopener noreferrer">NEMO</a>, a European Defence Fund (EDF) project developing adaptable, multilingual document recognition and language technologies for European defence institutions.',
      'My background is in quantitative economic history (PhD, London School of Economics), combining econometric methods, automated transcription, natural language processing, and network analysis to study long-run wealth inequality, social mobility, and elite persistence.',
    ],
  },

  workingPapers: [
    {
      title:
        'From Records to Riches: An Automated Pipeline for Digitising French Tax Records, 1790-1870',
      authors: 'with Noah Sutter',
      images: [
        {
          label: '(a) False Matches',
          src: 'assets/images/records_to_riches_8a.png',
        },
        {
          label: '(b) Sample',
          src: 'assets/images/records_to_riches_8b.png',
        },
        {
          label: '(c) Attenuation',
          src: 'assets/images/records_to_riches_8c.png',
        },
      ],
      pdf: 'papers/From_Records_to_Riches_An_Automated_Pipeline_for_Digitising_French_Tax_Records_1790-1870.pdf',
      abstract:
        'The <em>Tables des Successions et Absences</em> constitute one of the richest sources for studying wealth, inequality, and social mobility in modern France, recording individual-level wealth at death for the entire population from 1791 to 1870, yet they have remained largely inaccessible at scale. Prior digitisation efforts such as the <em>Enquête TRA</em> (approximately 56,000 individuals) are too small for disaggregated or linked intergenerational analysis. This paper presents an automated deep learning pipeline for digitising these handwritten tabular records. Applied across twenty French <em>départements</em>, the pipeline produces a database of over 5.3 million individual inheritance records, enabling fine-grained analysis by class, occupation, and region.<br><br>As digitisation pipelines and empirical regressions are typically evaluated in isolation, low aggregate transcription error rates can conceal non-random measurement error that biases downstream estimates. We pair the pipeline with a diagnostic framework examining how heteroskedastic extraction noise, record-linkage errors, and language-model priors propagate into econometric estimates of inequality and mobility, alongside open-source model weights and workshops for the wider research community.',
    },
    {
      title:
        'The Persistence of the Aristocracy: Financial and Social Measures, England and Wales (1858-1907)',
      authors: null,
      image: 'assets/images/aristocracy_graph.png',
      pdf: 'papers/paper_aristocracy.pdf',
      abstract:
        'This study challenges narratives of aristocratic decline between 1858 to 1907, showing the resilience of title-holders to globalisation, industrialisation, and democratisation. Constructing a novel dataset of 2.2 million wealth-holders and genealogical links, it shows that title-holder wealth and status were highly persistent, and adapted through marriages and new title grants. I show this through the construction of several new measures of: wealth persistence, social mobility and hereditary background.',
    },
    {
      title:
        'The Structure and Evolution of Personal Faith in God: England, 1300-1858',
      authors: 'with Neil J. Cummins',
      image: 'assets/images/faith_graph.png',
      pdf: 'papers/The_Structure_and_Evolution_of_Personal_Faith_in_God_England_1300-1858.pdf',
      abstract:
        'Using the full texts of roughly 26,000 English wills spanning 1300 to 1858, we construct quantitative measures of individual religiosity. We distinguish pro-forma performative belief in the preamble (<em>nominal religiosity</em>) from non-template religious expression in the substantive body of the will (<em>real religiosity</em>), and combine these indices with religious bequests and actions to estimate a continuous individual-level proxy for <em>latent religiosity</em> over five centuries.',
    },
    {
      title:
        'Business Among Friends: Personal Connections and Client Sharing in Merchant Banking, c. 1900',
      authors: null,
      image: 'assets/images/banks_graph.png',
      pdf: 'papers/paper_banks.pdf',
      abstract:
        "This paper explores the crucial role of merchant banks in early 20th century London in facilitating short-term credit and mitigating information asymmetries across long distances. Through network analysis and a novel biographical dataset of 164 bankers, it investigates the prevalence of 'relationship banking' and client sharing among banks. The findings reveal that borrowers often engaged with multiple banks, a practice tied to personal relationships between bankers, suggesting a collaborative network that influenced credit access. This study highlights the impact of personal connections on the international capital market.",
    },
  ],

  media: [
    {
      outlet: 'The Observer',
      date: 'November 2026',
      byline: 'James Tapper',
      title:
        'The science of Wolf Hall and Cromwell’s Reformation: Stats for 26,000 wills show that religion was in decline well before Henry VIII’s tantrums',
      url: 'https://observer.co.uk/news/science-technology/article/the-science-of-wolf-hall-and-cromwells-reformation',
      description:
        'Feature on our AI-assisted analysis of roughly 26,000 historical English wills spanning 1300 to 1858 (with Neil J. Cummins), separating formulaic religious preambles from substantive expressions of faith across the English Reformation.',
      paperUrl:
        'papers/The_Structure_and_Evolution_of_Personal_Faith_in_God_England_1300-1858.pdf',
    },
    {
      outlet: 'London School of Economics News',
      date: 'November 2026',
      byline: null,
      title:
        'LSE academic awarded UKRI Fellowship to unlock handwritten wills with AI',
      url: 'https://www.lse.ac.uk/lse-academic-awarded-ukri-fellowship-to-unlock-handwritten-wills-with-ai',
      description:
        'Coverage of the UKRI Turing AI Pioneer Fellowship project (<em>AI Infrastructure for the Historical Record: From Archives to Data</em>), partnering LSE with READ-COOP / Transkribus to transcribe and extract structured economic data from 1.2 million handwritten English wills.',
      paperUrl:
        'papers/The_Structure_and_Evolution_of_Personal_Faith_in_God_England_1300-1858.pdf',
    },
    {
      outlet: 'UK Research and Innovation (UKRI)',
      date: 'November 2026',
      byline: null,
      title: 'UKRI invests in 20 Turing AI Fellows to strengthen UK capability',
      url: 'https://www.ukri.org/news/ukri-invests-in-20-turing-ai-fellows-to-strengthen-uk-capability/',
      description:
        'National announcement of £39 million in UKRI funding across 20 new Turing AI Fellowships, including the Turing AI Pioneer Fellowship project <em>AI Infrastructure for the Historical Record: From Archives to Data</em> with LSE and READ-COOP / Transkribus.',
      paperUrl:
        'papers/The_Structure_and_Evolution_of_Personal_Faith_in_God_England_1300-1858.pdf',
    },
    {
      outlet: 'Le Monde',
      date: 'November 2023',
      byline: 'Antoine Reverchon',
      title:
        '« Malgré ce que nous avons appris à l’école sur la révolution industrielle, la richesse reste inextricablement liée à la détention d’un titre de noblesse »',
      url: 'https://www.lemonde.fr/idees/article/2023/11/23/malgre-ce-que-nous-avons-appris-a-l-ecole-sur-la-revolution-industrielle-la-richesse-reste-inextricablement-liee-a-la-detention-d-un-titre-de-noblesse_6201847_3232.html',
      description:
        '<em>Le Monde Idées</em> feature on my British aristocracy study, discussing how title-holding wealth persisted and adapted across industrialisation, globalisation, and democratisation across 2.2 million probate and genealogical records.',
      paperUrl: 'papers/paper_aristocracy.pdf',
    },
  ],

  workshops: [
    {
      title: 'Automated Transcription for Economic History',
      url: 'https://rb.gy/ndqx84',
      image: 'assets/images/cv_anim.gif',
      alt: 'Automated Transcription Workshop',
      description:
        'These workshops provide a basic introduction to automated transcription for economic history. They are aimed at historical researchers, with no technical expertise, and aim to provide a practical hands-on introduction to both rules-based and deep learning techniques.',
      links: [
        { label: 'Part I', url: 'https://rb.gy/ndqx84' },
        { label: 'Part II', url: 'https://rb.gy/iiq6kx' },
      ],
    },
    {
      title: 'Neural Networks: Building an Intuitive Understanding',
      url: 'https://rb.gy/aolnqw',
      image: 'assets/images/network_anim.gif',
      alt: 'Neural Networks Workshop',
      description:
        'These workshops are aimed at showing the intuition behind neural networks. They provide an interactive learning experience, where participants use basic building blocks to build machine learning models, from linear regression to simple artificial neural networks.',
      links: [],
    },
  ],

  contact: [
    {
      label: 'aureliusnoble@gmail.com',
      url: 'mailto:aureliusnoble@gmail.com',
      icon: 'assets/icons/email_icon.png',
      alt: 'Email Icon',
      external: false,
    },
    {
      label: 'github.com/aureliusnoble',
      url: 'https://github.com/aureliusnoble',
      icon: 'assets/icons/github_icon.svg',
      alt: 'GitHub Icon',
      external: true,
    },
    {
      label: '@AureliusNoble',
      url: 'https://twitter.com/AureliusNoble',
      icon: 'assets/icons/X_icon.png',
      alt: 'X Icon',
      external: true,
    },
  ],
};
