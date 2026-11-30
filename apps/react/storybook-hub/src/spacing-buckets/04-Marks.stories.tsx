import { SideNavigation } from "@canonical/react-ds-app";
import { Accordion, Button } from "@canonical/react-ds-global";
import { Field, Form } from "@canonical/react-ds-global-form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BucketPage, DesktopFrame, Peer, Row } from "./measure.js";

const meta = {
  title: "Spacing buckets/04 Marks",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const submit = (): void => undefined;

/**
 * Each peer pairs a mark with its label. The orange band is the gap between
 * them: 8px in every tier, for every mark. Standard icons also take the
 * tier's body icon size; the Switch keeps its own 32×16px track. A row
 * without a mark keeps its label where a marked row's label starts only when
 * the component reserves the column; neither changes the label's block padding or baseline.
 */
export const Marks: Story = {
  name: "04 Marks",
  render: () => (
    <BucketPage
      rule="Every mark sits 8px from its label, and a standard icon takes the tier body icon size; neither the gap nor the mark changes the label's block padding or baseline."
      why="Icons, checkboxes, switches and disclosure chevrons all mark the text beside them, so they share the 8px mark gap. Standard icons also take the tier body icon size, 16px on Sites and 14px in Documentation and Applications; a Switch keeps its 32×16px track in every tier."
    >
      {(tier) => (
        <Row>
          <Peer name="Button, leading icon" measure="gaps" target=".button">
            <Button icon="edit">Edit</Button>
          </Peer>
          <Peer name="Checkbox" measure="gaps" target=".field-toggle-control">
            <Form onSubmit={submit} defaultValues={{ agree: true }}>
              <Field name="agree" inputType="checkbox" label="Subscribe" />
            </Form>
          </Peer>
          <Peer name="Switch" measure="gaps" target=".field-toggle-control">
            <Form onSubmit={submit} defaultValues={{ live: true }}>
              <Field name="live" inputType="switch" label="Live updates" />
            </Form>
          </Peer>
          <Peer name="Accordion" measure="gaps" target="summary">
            <Accordion>
              <Accordion.Item heading="Release notes">
                <p>Details</p>
              </Accordion.Item>
            </Accordion>
          </Peer>
          <Peer name="SideNavigation item" measure="gaps" target="li a">
            <DesktopFrame title="SideNavigation" className={tier}>
              <SideNavigation
                applicationName={tier}
                brand={<span aria-hidden="true">●</span>}
                defaultExpanded
                keyboardShortcut={false}
                currentUrl="#/machines"
                root={{
                  key: "root",
                  items: [
                    {
                      key: "group",
                      items: [
                        {
                          url: "#/machines",
                          label: "Machines",
                          icon: "folder",
                        },
                        { url: "#/images", label: "Images" },
                      ],
                    },
                  ],
                }}
              />
            </DesktopFrame>
          </Peer>
        </Row>
      )}
    </BucketPage>
  ),
};
