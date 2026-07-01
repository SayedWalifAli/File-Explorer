export const seedDocuments = [
  {
    filename: "310-ARCHITECTURE.md",
    title: "Architecture",
    content: `# Architecture

This document captures the architecture direction for Product A.

## Goals

- Keep the product modular
- Separate governance, epics, features, and stories
- Make future document discovery straightforward
`
  },
  {
    filename: "310-gov-high-level-spec.md",
    title: "High-level specification",
    content: `# High-level Specification

This governance note describes the high-level scope and constraints for Product A.
`
  },
  {
    filename: "311-100-epic-epic-a.md",
    title: "Epic A",
    content: `# Epic A

Epic A groups the first set of product outcomes and the features needed to deliver them.
`
  },
  {
    filename: "311-110-feature-feature-a.md",
    title: "Feature A",
    content: `# Feature A

Feature A supports Epic A and contains the first slice of user value.
`
  },
  {
    filename: "311-111-story-story-a.md",
    title: "Story A",
    content: `# Story A

As a user, I want a focused workflow so I can complete the main task quickly.
`
  },
  {
    filename: "311-112-story-story-b.md",
    title: "Story B",
    content: `# Story B

As a user, I want supporting information so I can make decisions with confidence.
`
  },
  {
    filename: "312-100-epic-epic-b.md",
    title: "Epic B",
    content: `# Epic B

Epic B groups the next set of outcomes after the first epic has been established.
`
  },
  {
    filename: "312-110-feature-feature-a.md",
    title: "Feature A",
    content: `# Feature A

This feature belongs to Epic B and can evolve independently from similarly named features.
`
  },
  {
    filename: "312-111-story-story-a.md",
    title: "Story A",
    content: `# Story A

As a user, I want the Epic B workflow to be discoverable from the file explorer.
`
  },
  {
    filename: "312-120-feature-feature-b.md",
    title: "Feature B",
    content: `# Feature B

Feature B expands Epic B with an additional product capability.
`
  }
];

const file = (id, name) => ({
  id,
  name,
  type: "file",
  filename: name
});

const folder = (id, name, children = []) => ({
  id,
  name,
  type: "folder",
  children
});

export const initialTree = folder("root", "300-product", [
  folder("product-a", "310-product-a", [
    folder("governance", "310-governance", [
      file("file-310-architecture", "310-ARCHITECTURE.md"),
      file("file-310-gov-spec", "310-gov-high-level-spec.md")
    ]),
    folder("epic-a", "311-epic-a", [
      file("file-311-100-epic-a", "311-100-epic-epic-a.md"),
      file("file-311-110-feature-a", "311-110-feature-feature-a.md"),
      file("file-311-111-story-a", "311-111-story-story-a.md"),
      file("file-311-112-story-b", "311-112-story-story-b.md")
    ]),
    folder("epic-b", "312-epic-b", [
      file("file-312-100-epic-b", "312-100-epic-epic-b.md"),
      file("file-312-110-feature-a", "312-110-feature-feature-a.md"),
      file("file-312-111-story-a", "312-111-story-story-a.md"),
      file("file-312-120-feature-b", "312-120-feature-feature-b.md")
    ])
  ])
]);
