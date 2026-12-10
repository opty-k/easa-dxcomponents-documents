import {
  Button,
  withConfiguration
} from '@pega/cosmos-react-core';

import type { PConnFieldProps } from './PConnProps';
import './create-nonce';

import StyledPegaExtensionsDocumentGenerateWrapper from './styles';
import { useState } from 'react';

// interface for props
interface PegaExtensionsDocumentGenerateProps extends PConnFieldProps {
}

// props passed in combination of props from property panel (config.json) and run time props from Constellation
// any default values in config.pros should be set in defaultProps at bottom of this file
function PegaExtensionsDocumentGenerate(props: PegaExtensionsDocumentGenerateProps) {
  const { value, displayValue, label, purpose, tooltip } = props;

  const [downloading, setDownloading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(false);

  function downloadBase64File(base64Data: string, fileName: string, mimeType: string) {
  		// Convert Base64 to a Blob
  		const byteCharacters = atob(base64Data);
  		const byteNumbers = new Array(byteCharacters.length);
  		for (let i = 0; i < byteCharacters.length; i+=1) {
    		byteNumbers[i] = byteCharacters.charCodeAt(i);
  		}
  		const byteArray = new Uint8Array(byteNumbers);
  		const blob = new Blob([byteArray], { type: mimeType });

  		// Create a temporary link element
  		const link = document.createElement("a");
  		link.href = URL.createObjectURL(blob);
  		link.download = fileName;
  		document.body.appendChild(link);
  		link.click();

  		// Cleanup
  		document.body.removeChild(link);
  		URL.revokeObjectURL(link.href);
	}

	function handleClick() {
		const dataViewName = "D_DocumentGenerate";
		const parameters = {
			ID: value,
			Purpose: purpose
		};
		const context = "app/primary_1";
		const options = {
			invalidateCache: true,
		};
		setDownloading(true);
		PCore.getDataPageUtils().getPageDataAsync(dataViewName, context, parameters, options).then((response: any) => {
			const err = response?.pyErrorMessage;
			if (!err)
			{							
				const fileName = response?.FileName;
				const mimeType = response?.MimeType;
				const content = response?.Content;	
				downloadBase64File(content, fileName, mimeType);				
			}
			else
			{
				setErrorMessage(err);
			}
			setDownloading(false);
		}).catch((error: any) => {
			setDownloading(false);
			setErrorMessage(error);			
			
			console.log("Generate FAILED: ", error);
			console.log("Generate FAILED: ", errorMessage);
		});  
	}	
		
  function displayString() {
	  return displayValue || label || "Generate";
  }
	
  if (value == null) return null;	
  return (
    <StyledPegaExtensionsDocumentGenerateWrapper>
		<Button
			label={tooltip}
			variant='link'
			compact={false}
			onClick={handleClick}
		>
			{downloading ? "Generating..." : displayString()}
		</Button>		
    </StyledPegaExtensionsDocumentGenerateWrapper>
  );
};


export default withConfiguration(PegaExtensionsDocumentGenerate);
