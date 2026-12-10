# Generate Document DX component 

## Purpose
This component allows you to put in UI link to generate and download desired document e.g. pdf containing exported case data 
Link can be put in any view and thus avaiable from any view, desired document is generated at the moment link is clicked.
This is advantage in comparision to document generated as attachemnt which is generated at specific step of flow. 

## Implementation
Link is rendered by DX component which calls D_DocumentGenerate data page, this data page is sourced from activity which can be customized to generate desired data.
Especially it can use existing DocumentContent mechanism to generate pdf.

## Use
1. add DocumentGenerate component to your application   
2. add DocumentGenerate DX component to your UI  
2.1 value of property used to render component will be passed as parameter to document generate activity   
2.2 value providecas Purpose parameter of component will be also passed to document generate activity  
2.3 example: use case key/ID as value and "Export" as purpose for link to export case data  
2.4 NOTE: do not use .pzInsKey or .pyID directly in flow action view, Constellation gets confused when these properties are submitted, insetad create separate propertykeeping these values  
3. in your application ruleset override DocumentGenerate activity of Data-DocumentGenerate  
4. inside overriden activity implement mechanism to create document content  
4.1 use parameters passed from DX component  
4.2 set required properties of Data-DocumentGenerate class, for reference see DocumentGenerate template activity in DocumentGenerate ruleset 

