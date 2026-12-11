import { graphql } from "react-relay";
import definitionsQuery from "./__generated__/PrismDefinitionsQuery.graphql.js";
import termQuery from "./__generated__/PrismTermQuery.graphql.js";

export type {
  PrismDefinitionsQuery,
  PrismDefinitionsQuery$data,
} from "./__generated__/PrismDefinitionsQuery.graphql.js";
export type {
  PrismTermQuery,
  PrismTermQuery$data,
} from "./__generated__/PrismTermQuery.graphql.js";

/**
 * Every ontology the graph has loaded, with its classes and properties: what
 * the tree, the neighbourhood and the overview are drawn from.
 */
export const prismDefinitionsQuery = definitionsQuery;

/** One term, a class or a property, named by its IRI or compact name. */
export const prismTermQuery = termQuery;

// Read by relay-compiler only; see PrismClasses.ts.
void (() => graphql`
  query PrismDefinitionsQuery {
    ontologies {
      prefix
      namespace
      label
      classes {
        uri
        _meta {
          curie
          title
        }
        isAbstract
        superclass {
          uri
        }
      }
      properties {
        uri
        label
        kind
        range
        domain {
          uri
        }
      }
    }
  }
`);

void (() => graphql`
  query PrismTermQuery($term: String!) {
    ontologyClass(uri: $term) {
      uri
      _meta {
        curie
        title
        comment
        definition
      }
      isAbstract
      instanceCount
      superclass {
        uri
        _meta {
          curie
          title
        }
      }
      subclasses {
        uri
        _meta {
          curie
          title
        }
      }
      properties {
        name
        required
        singular
        inherited
        property {
          uri
          label
          kind
          range
        }
      }
    }
    ontologyProperty(uri: $term) {
      uri
      label
      definition
      kind
      range
      functional
      domain {
        uri
        _meta {
          curie
          title
        }
      }
      inverse {
        uri
        label
      }
    }
  }
`);
