import { CodeBlock } from "@/components/code-block";
import { OriginCodeBlock } from "@/components/origin-code-block";
import { SiteFooter } from "@/components/site-footer";
import { readSetupGuide } from "@/lib/polish/read-setup-guide";

const GUIDE_URL = "https://github.com/extend-commerce/extend-shopify-registry/blob/main/docs/polish-setup.md";

const INLINE_CODE_PATTERN = /(`[^`]+`)/g;

// The guide marks inline code with backticks. The page draws it as code and everything else as text.
function InlineText({ text }: { text: string }) {
  return (
    <>
      {text.split(INLINE_CODE_PATTERN).map((part, index) =>
        part.startsWith("`") ? (
          <code key={index} className="text-[0.8125rem]">
            {part.slice(1, -1)}
          </code>
        ) : (
          part
        ),
      )}
    </>
  );
}

function formatStepNumber(index: number): string {
  return `${index + 1}.`;
}

const HEADING_CLASS = "text-[0.9375rem] font-(--es-font-weight-bold)";

function Section({ children }: { children: React.ReactNode }) {
  return <section className="flex flex-col gap-3">{children}</section>;
}

export default function SetupPage() {
  const guide = readSetupGuide();

  return (
    <main className="mx-auto flex w-full max-w-[44rem] flex-col gap-8 px-6 py-12">
      <header className="flex flex-col gap-2">
        <h1 className="text-[1.25rem] leading-7 font-(--es-font-weight-bold)">Set up your agent</h1>
        <p className="text-(color:--es-text-secondary)">
          Connect 3 MCP servers to your coding agent and add one line to its instructions. It takes about 10 minutes.
        </p>
      </header>

      <Section>
        <h2 className={HEADING_CLASS}>The 3 MCPs</h2>
        <ul className="flex flex-col gap-2">
          {guide.mcps.map((mcp) => (
            <li key={mcp.name}>
              <span className="block font-(--es-font-weight-medium)">{mcp.name}</span>{" "}
              <span className="text-(color:--es-text-secondary)">{mcp.job}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section>
        <h2 className={HEADING_CLASS}>Run Polish</h2>
        <p>Polish runs on your machine. Keep it running while you work.</p>
        <CodeBlock code={guide.runPolishCommands} />
      </Section>

      <Section>
        <h2 className={HEADING_CLASS}>Connect Polish</h2>
        <p>Polish&apos;s address is the one this page is served from, plus /mcp. For Claude Code, run this in your app repo:</p>
        <OriginCodeBlock code={guide.polishAddCommand} />
        <p>For another agent that reads a .mcp.json file, add this:</p>
        <OriginCodeBlock lang="json" code={guide.polishConfigJson} />
        <p className="text-(color:--es-text-secondary)">
          On Vercel, Polish answers its own addresses with no setup. Anywhere else it only answers requests for localhost unless you allow another host. The guide shows how.
        </p>
      </Section>

      <Section>
        <h2 className={HEADING_CLASS}>Connect the other 2 MCPs</h2>
        <p>Add the Shopify Dev MCP:</p>
        <CodeBlock code={guide.shopifyDevAddCommand} />
        <p>Add the shadcn MCP. It needs shadcn initialized in your app:</p>
        <CodeBlock code={guide.shadcnInitCommand} />
        <p>Register our registry so the shadcn MCP can find our components:</p>
        <OriginCodeBlock code={guide.registryAddCommand} />
      </Section>

      <Section>
        <h2 className={HEADING_CLASS}>Tell your agent to use Polish</h2>
        <p>Add this line to your app repo&apos;s CLAUDE.md or AGENTS.md:</p>
        <CodeBlock lang="md" overflow="wrap" code={guide.agentInstruction} />
        <p className="text-(color:--es-text-secondary)">
          This one line works for admin pages and for POS, checkout, and customer account extensions
        </p>
      </Section>

      <Section>
        <h2 className={HEADING_CLASS}>Building for POS</h2>
        <p>
          <InlineText text={guide.pos.intro} />
        </p>
        <p className="font-(--es-font-weight-medium)">The checks your agent runs</p>
        <div role="list" className="flex flex-col gap-2">
          {guide.pos.devMcpSteps.map((step, index) => (
            <p key={step} role="listitem">
              <span className="font-(--es-font-weight-medium)">{formatStepNumber(index)}</span> <InlineText text={step} />
            </p>
          ))}
        </div>
        <p className="text-(color:--es-text-secondary)">
          <InlineText text={guide.pos.telemetryNote} />
        </p>
      </Section>

      <Section>
        <h2 className={HEADING_CLASS}>Building for checkout</h2>
        <p>
          <InlineText text={guide.checkout.intro} />
        </p>
        <p className="font-(--es-font-weight-medium)">The checks your agent runs</p>
        <div role="list" className="flex flex-col gap-2">
          {guide.checkout.devMcpSteps.map((step, index) => (
            <p key={step} role="listitem">
              <span className="font-(--es-font-weight-medium)">{formatStepNumber(index)}</span> <InlineText text={step} />
            </p>
          ))}
        </div>
      </Section>

      <Section>
        <h2 className={HEADING_CLASS}>Building for customer accounts</h2>
        <p>
          <InlineText text={guide.customerAccount.intro} />
        </p>
        <p className="font-(--es-font-weight-medium)">The checks your agent runs</p>
        <div role="list" className="flex flex-col gap-2">
          {guide.customerAccount.devMcpSteps.map((step, index) => (
            <p key={step} role="listitem">
              <span className="font-(--es-font-weight-medium)">{formatStepNumber(index)}</span> <InlineText text={step} />
            </p>
          ))}
        </div>
      </Section>

      <a className="w-fit text-(color:--es-text-link) fine-hover:underline" href={GUIDE_URL}>
        Read the full setup guide for the design skills, the app word list and the opt-out steps
      </a>

      <SiteFooter />
    </main>
  );
}
