import { ICON_NAMES, type IconName } from "@canonical/ds-assets";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  componentNameOf,
  glyphOf,
  masked,
  square,
} from "../../../storybook/icons/fixtures.js";
import { LinkIcon, SuccessFillIcon, UserIcon } from "./glyphs/index.js";
import Component from "./Icon.js";
import IconProvider from "./IconProvider.js";

/** Custom icon names, which a real application declares in `CustomIcons`. */
const maasSquare = "maas-square" as IconName;
const maasFrame = "maas-frame" as IconName;

const meta = {
  title: "components/Icon",
  component: Component,
  args: {
    icon: "user",
    children: square,
  },
  argTypes: {
    icon: {
      options: ICON_NAMES,
      control: { type: "select" },
      description: "The name of the icon to display.",
    },
    children: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Icons are visual symbols that represent actions, objects, or concepts. Each `@canonical/ds-assets` icon is a component (`UserIcon`, `WarningIcon`, …) that carries its own glyph, so it draws on first paint without a request, and only the icons an application imports ship. `Icon` is their shared base, and the base for an application's own icons.",
      },
    },
  },
} satisfies Meta<typeof Component>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: ({ icon, children: _, ...args }) => {
    const Glyph = glyphOf(icon);
    return <Glyph {...args} />;
  },
};

export const Size: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Icons are sized relative to the `font-size` of their container.",
      },
    },
  },
  render: () => (
    <div>
      <h1>
        Button&nbsp;
        <LinkIcon />
      </h1>
      <h2>
        Variants&nbsp;
        <LinkIcon />
      </h2>
      <h3>
        Positive&nbsp;
        <LinkIcon />
      </h3>
      <h4>
        Usage&nbsp;
        <LinkIcon />
      </h4>
      <h5>
        When to use&nbsp;
        <LinkIcon />
      </h5>
      <h6>
        To indicate a positive and/or prominent action&nbsp;
        <LinkIcon />
      </h6>
    </div>
  ),
};

export const Color: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Icons inherit the color of their parent element. Set `color` on a parent element to change the icon color.",
      },
    },
  },
  render: () => (
    <div>
      <p style={{ color: "blue" }}>
        Blue
        <UserIcon />
      </p>
      <p style={{ color: "red" }}>
        Red
        <UserIcon />
      </p>
      <p style={{ color: "green" }}>
        Green
        <UserIcon />
      </p>
    </div>
  ),
};

export const SharedSymbols: Story = {
  name: "Shared symbols",
  parameters: {
    docs: {
      description: {
        story:
          "Inside an `IconProvider`, the first instance of each icon stamps its glyph as a `<symbol>` and every other instance references it, so a repeated icon carries its paths once. Wrap the application root in one.",
      },
    },
  },
  render: () => (
    <IconProvider>
      <ul>
        {["Alice", "Bob", "Carol"].map((name) => (
          <li key={name}>
            <UserIcon /> {name} <SuccessFillIcon aria-label="Active" />
          </li>
        ))}
      </ul>
    </IconProvider>
  ),
};

export const CustomIcon: Story = {
  name: "Custom icon",
  parameters: {
    docs: {
      description: {
        story:
          "An application's own icon passes its SVG content to `Icon` as `children`: a 16x16 viewBox and `currentColor` fills. Declare its name in the `CustomIcons` interface of `@canonical/ds-assets` and prefix it with the product (`maas-`). Pass a function to receive the symbol id, and prefix any id inside the content, such as a mask, with it.",
      },
    },
  },
  render: () => (
    <p>
      <Component icon={maasSquare}>{square}</Component>
      <Component icon={maasFrame}>{masked}</Component>
    </p>
  ),
};

export const AllIcons: Story = {
  name: "All icons",
  parameters: {
    docs: {
      description: {
        story: "Every icon `@canonical/ds-assets` ships, by component name.",
      },
    },
  },
  render: () => (
    <IconProvider>
      <ul
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(14rem, 1fr))",
          gap: "0.5rem",
          listStyle: "none",
          padding: 0,
        }}
      >
        {ICON_NAMES.map((icon) => {
          const Glyph = glyphOf(icon);
          return (
            <li key={icon}>
              <Glyph /> <code>{componentNameOf(icon)}</code>
            </li>
          );
        })}
      </ul>
    </IconProvider>
  ),
};
