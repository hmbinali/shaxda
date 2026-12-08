<script lang="ts">
  import { base, resolve } from "$app/paths";
  import { siteContent } from "@shaxda/i18n";
  import { absoluteUrl, ogImagePath } from "$lib/site/metadata";
  import StoreLinks from "./StoreLinks.svelte";
  import { landingStructuredData } from "./structured-data";

  const { pages, nav, metadata, accountDelete } = siteContent.so;
  // TODO(translation-review): Discovery Phase 1 home title and Somali web copy.
  const title = "Shaxda — Ciyaarta Shaxda Soomaaliyeed";
  const description =
    "Shaxdu waa ciyaar Soomaaliyeed oo laba qof ay ku tartamaan. Baro sida jare loo sameeyo, ama qof kula jooga kula ciyaar hal qalab.";
  const sections = [
    {
      heading: "Sidee loo ciyaaraa shaxda?",
      paragraphs: [
        "Laba qof iyo laba iyo toban dhagax oo midkiiba leeyahay ayaa ku filan ciyaarta shaxda. Looxu wuxuu leeyahay saddex afar-gees oo isku dhex jira. Khadad ayaa isku xira bartamaha dhinacyadooda. Dhagaxa waxaad dhigaysaa meel uu khadku ku leexdo ama ay laba khad ku kulmaan. Guud ahaan waxaa jira afar iyo labaatan barood.",
        "Midba markiisa ayuu hal dhagax dhigaa. Inta aad meel u raadinayso dhagaxaaga, fiiri meesha uu qofka kale laba dhagax isugu keenay. Haddii uu dhagax saddexaad ku daro oo ay saddexduba ku wada jiraan hal sadar oo toosan oo isku xiran, jare ayuu sameeyay.",
      ],
    },
    {
      heading: "Yaa dhaqaaqa marka looxu buuxsamo?",
      paragraphs: [
        "Inta dhagaxyada la dhigayo, jare dhagax laguma qabsado. Qofka ugu horreeya ee jare sameeya ayaa hela horraynta. Haddii labadiinuba aad dhigista ku dhammaysataan jare la’aan, horraynta waxaa hela qofkii labaad ee dhagax dhigay. Marka looxu buuxsamo, qofka horraynta leh ayaa marka hore hal dhagax ka saara kuwa qofka kale. Dabadeed qofka kale ayaa isna mid ka saara.",
        "Waxaa markaas bannaanaada laba barood. Qofkii horraynta helay ayaa marka hore u dhaqaajiya dhagax meel bannaan oo khad toos ahi ku xiro barta uu joogo. Haddii dhaqaaqaasi sameeyo jare cusub, wuxuu qabsan karaa hal dhagax oo ka mid ah kuwa qofka kale. Ka hor intaadan dhaqaaqin, eeg jidka aad u furayso dhagaxyada kaa soo horjeeda.",
      ],
    },
  ];
  const url = absoluteUrl("/");
  const image = absoluteUrl(ogImagePath);
  const structuredData = landingStructuredData(url, image);
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href={url} />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Shaxda" />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={url} />
  <meta property="og:image" content={image} />
  <meta property="og:image:alt" content={metadata.ogImageAlt} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:type" content="image/png" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={description} />
  <meta name="twitter:image" content={image} />
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- JSON escapes every opening angle bracket. -->
  {@html structuredData}
</svelte:head>

<div class="mx-auto max-w-6xl px-5 pb-12 sm:px-8">
  <header
    class="grid items-center gap-8 border-b border-board-700/25 py-10 md:grid-cols-[3fr_2fr] md:py-16"
  >
    <div class="space-y-5">
      <p class="text-sm font-semibold text-board-700">
        {pages.home.heroEyebrow}
      </p>
      <h1 class="font-serif text-6xl text-board-900 sm:text-8xl">
        {pages.home.heroTitle}
      </h1>
      <p class="max-w-lg text-lg leading-8">{description}</p>
      <StoreLinks />
      <div
        class="flex flex-wrap gap-x-6 gap-y-3 font-semibold underline underline-offset-4"
      >
        <a href={resolve("/learn")}>{nav.learnRules}</a>
        <a href={resolve("/local")}>{nav.localPlay}</a>
      </div>
    </div>
    {#each pages.learn.sections as section (section.id)}
      {#if "photo" in section && section.photo}
        <figure class="mx-auto max-w-sm">
          <img
            class="h-auto w-full rounded-xl"
            width={section.photo.width}
            height={section.photo.height}
            src={`${base}${section.photo.src}`}
            alt={section.photo.alt}
          />
          <figcaption class="mt-2 text-sm text-board-700">
            {section.photo.caption}
          </figcaption>
        </figure>
      {/if}
    {/each}
  </header>
  <article class="mx-auto max-w-prose space-y-8 py-10">
    {#each sections as section (section.heading)}
      <section class="space-y-3">
        <h2 class="font-serif text-3xl">{section.heading}</h2>
        {#each section.paragraphs as paragraph (paragraph)}<p class="leading-7">
            {paragraph}
          </p>{/each}
      </section>
    {/each}
    <a
      class="font-semibold underline underline-offset-4"
      href={resolve("/learn")}>{pages.learn.hero.heading}</a
    >
  </article>
  <footer
    class="flex flex-wrap gap-6 border-t border-board-700/25 pt-6 text-sm underline underline-offset-4"
  >
    <a href={resolve("/legal")}>{nav.legal}</a>
    <a href={resolve("/legal#tirtirid")}>{accountDelete.title}</a>
    <a href="mailto:hi@shaxda.app">hi@shaxda.app</a>
  </footer>
</div>
