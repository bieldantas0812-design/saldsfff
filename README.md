# TÓRIO TOOLS | Whisk Studio Automation

Esta é uma extensão completa para Google Chrome projetada para automatizar a geração de imagens em lote no Google Whisk (Imagen).

## Funcionalidades Principais
- **Fila de Prompts:** Cole múltiplos prompts (um por linha) e execute-os sequencialmente.
- **Automação Inteligente:** Preenchimento automático, disparo de geração e detecção de conclusão.
- **Download Organizado:** Baixa automaticamente as imagens geradas com nomes padronizados (ex: `projeto_prompt001_img01.png`).
- **Controle Total:** Pause, continue ou interrompa a automação a qualquer momento.
- **Logs em Tempo Real:** Acompanhe cada etapa do processo através de um log visual.
- **Configurações Avançadas:** Ajuste delays, número de tentativas e comportamento de download.

## Estrutura do Projeto
- `manifest.json`: Configurações da extensão (Manifest V3).
- `popup.html/css/js`: Interface principal da extensão.
- `options.html/css/js`: Página de configurações e histórico.
- `background.js`: Orquestrador da automação em segundo plano.
- `content.js`: Script que interage diretamente com a página do Google Whisk.
- `utils.js`: Funções utilitárias compartilhadas.

## Como Instalar (Modo Desenvolvedor)
1. Baixe todos os arquivos deste projeto para uma pasta em seu computador.
2. Abra o Google Chrome e acesse `chrome://extensions/`.
3. No canto superior direito, ative o **Modo do desenvolvedor**.
4. Clique no botão **Carregar sem compactação** no canto superior esquerdo.
5. Selecione a pasta onde você salvou os arquivos.
6. A extensão "TÓRIO TOOLS" aparecerá na sua lista. Fixe-a na barra de ferramentas para facilitar o acesso.

## Como Usar
1. Abra o [Google Whisk/Imagen](https://whisk.google.com/).
2. Clique no ícone da extensão TÓRIO TOOLS.
3. Cole sua lista de prompts no campo de texto (um por linha).
4. Clique em **Iniciar Automação**.
5. Acompanhe o progresso e os downloads automáticos.

## Notas de Desenvolvimento
- **Ícones:** Removi as referências de ícones do `manifest.json` para evitar erros de carregamento, já que não posso gerar arquivos de imagem diretamente. Você pode adicionar seus próprios ícones na pasta `icons/` e restaurar as referências no manifesto se desejar.
- A detecção de elementos na página do Whisk utiliza seletores robustos para garantir funcionamento mesmo com pequenas mudanças na interface do Google.
- O sistema de download utiliza a API `chrome.downloads`, garantindo que os arquivos sejam salvos na sua pasta padrão de downloads de forma organizada.
- O estado da automação é persistido, permitindo que você feche o popup sem interromper o processo (o background script continua rodando).
