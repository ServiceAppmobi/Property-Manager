# Legacy Dynamics CRM model clues — not current Dataverse metadata

Status: extracted from historical SharePoint project documents. This is evidence for discovery, not a verified description of the current Dynamics 365 environment. Do not use labels or numeric values as Dataverse logical names, GUIDs, or current option-set values without live metadata verification.

## Evidence sources reviewed
- Properties Platform - works.docx (personal SharePoint drive; updated 2023-01-11): historical project diary covering Dynamics CRM integration, contact synchronization and user-role descriptions.
- 2020.01.26 PropertiesPlatform - Requrement's.docx (personal SharePoint drive; updated 2020-01-28): historical portal requirements describing CRM as the central data system and portal data as CRM-derived.
- 2016.07.24 Dokumentacja-iZarzadca.docx (SharePoint project_resources site; updated 2020-01-28): historical implementation documentation describing CRM Azure repositories/controllers and entity-oriented operations.

## Historical business entities and relationships
- Account — used for a community/condominium account. Community lists and selected-community operations return Account records.
- Contact — used for people. Community membership/management/accountant lists return Contact records.
- Apartment/local — apartment/local records are associated with a community and tenant/owner contacts. A contact could be both tenant and owner for one apartment.
- Basement, garage and other real-estate elements — documented as real-estate elements associated with the relevant community/property structure.
- Documents/announcements — historical DocumentsRepository includes community announcements (Ads). The 2020 requirements describe announcements, documents, inspections, reported causes/cases, SMS and email history as CRM-derived or CRM-managed.
- Cases/reported causes — historical requirements call these Causes and describe subject, account, tenant, type, reporting source, contact, ID and status.
- Financial records — invoices, bills, payments, advances, income, rent and financial settings were expected to be read from or written to CRM.

These are business labels from legacy documentation. Exact current Dataverse tables, schema names, relationships and whether concepts were consolidated or renamed remain unknown.

## Historical role and relationship clues
| Label | Historical value |
|---|---:|
| PropertyManager | 100000000 |
| Accountant | 100000003 |
| Tenant | 100000004 |
| Owner | 100000005 |
| AppUser | 100000009 |
| BoardMember | 100000011 |
| ServiceProvider | 100000006 |
| Inspector | 100000007 |
| DebtCollector | 100000012 |

The 2022 project diary says a newly created Property Manager contact defaults to AppUser; a Contact assigned to an apartment can appear as Tenant or Owner; one Contact can be both Tenant and Owner for an apartment; Board Member and Accountant are Contacts assigned to an Account (Community); and Board Member and Accountant had the same Web Console access as Property Manager in that historical implementation.

Do not hardcode these values in the new Portal. They may be legacy CRM option-set values and do not establish today's authorization policy. Read current choice metadata and effective access rules from the live environment.

## Historical integration behavior
The 2020 requirements explicitly describe CRM as the central database and require portal/mobile changes to be reflected in CRM. They describe users seeing only properties/apartments assigned to them in Dynamics; tenant visibility limited to assigned property elements and activities; owner visibility across the history of the apartment; property administrator visibility scoped to the assigned Account/community; contacts, apartments, tenant/owner assignments, announcements, causes, activities, messages, inspections and financial records sourced from CRM; and portal modifications written back to CRM.

The older implementation document names repositories/controllers such as CommunityRepository, RealEstatesRepository, DocumentsRepository, CommunityApiRepository and methods for community membership, selected community, local/apartment lists, community members and management. These are historical code concepts, not a current supported API contract.

## Consequence for the new Portal
This evidence supports the agreed ownership boundary: Dynamics is the authority for communities, property/apartment records, people, roles/relationships, resident documents and associated business processes. SharePoint remains the file store integrated with CRM. PostgreSQL in the new Portal is reserved for common-area availability, reservations, booking history and facility time blocks.

It does not provide enough information to implement a correct Dataverse adapter. Before coding entity queries or authorization, obtain live read-only metadata for:
1. Organization/environment URL and API version.
2. Table logical names, primary IDs and display/name columns.
3. Account/community to building/property to apartment/local relationships.
4. Contact to apartment roles and Account/community membership relationships.
5. Current role/choice definitions and actual security-role/team access.
6. Resident document table and SharePoint document-location/file relationship.
7. Current case/announcement/proposal/approval/voting tables, flows, plugins and custom APIs.
8. Authoritative mapping from Cognito identity to CRM Contact/SystemUser.

## Access status
The connected Microsoft SharePoint search/fetch tools were available and the three historical documents above were readable. No Dynamics 365/Dataverse connector or Dataverse metadata API action was available in the connected tool catalog. Plugin discovery for Dynamics 365 Dataverse CRM metadata and Dataverse returned no connector. SharePoint search found historical documentation, not live Dataverse metadata.

Therefore no live Dataverse schema, current records, roles, permissions or organization URL have been verified in this step. No CRM data was changed. Do not treat this document as a substitute for live metadata discovery.