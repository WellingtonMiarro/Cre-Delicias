# Site Crê Delícias

Loja com cardápio, sacola, pedidos pelo WhatsApp e painel administrador.
Feito com HTML, CSS, JavaScript, Three.js (3D) e Python (Flask + SQLite).

## Testar no seu computador
1. Instale o Python 3.10 ou mais novo (python.org).
2. Abra o terminal nesta pasta e rode:

       pip install -r requirements.txt
       python app.py

3. Abra http://localhost:5000
4. O painel fica em http://localhost:5000/#admin
   A senha inicial está em `dados/senha-inicial.txt`. Troque em "Dados da loja".

## Colocar na internet (exemplo: PythonAnywhere)
1. Crie uma conta em pythonanywhere.com e envie o .zip pela aba Files.
2. Abra um console Bash e rode (troque SEU_USUARIO):

       unzip Site_Cre_Delicias.zip
       pip install --user -r Site_Cre_Delicias/requirements.txt

3. Aba Web: "Add a new web app", "Manual configuration", mesma versão de Python do console.
4. Clique no arquivo "WSGI configuration file", apague tudo e cole:

       import os, sys
       os.environ["CRE_HTTPS"] = "1"
       os.environ["CRE_PROXY"] = "1"
       sys.path.insert(0, "/home/SEU_USUARIO/Site_Cre_Delicias")
       from app import app as application

5. Em "Force HTTPS", marque Enabled. Clique em Reload.
6. Entre em /#admin com a senha de `dados/senha-inicial.txt` e troque a senha.

Não serve hospedagem só de arquivos (GitHub Pages, por exemplo): sem o servidor Python
o site abre em modo demonstração e as mudanças ficam só no seu navegador.

## Antes de divulgar
- Ajuste as quantidades: todos os produtos começam com 10 unidades, um valor provisório.
- Confira os preços, copiados do cardápio online em 27/12/2026.
- Envie as fotos reais em Editar > Foto do produto. Sem foto, aparece a imagem 3D.
- Confirme os horários (o cardápio online não mostra a sexta-feira, então está como fechado).

## Cópia de segurança
Guarde a pasta `dados/`: nela ficam produtos, pedidos, fotos e senha.
Ela contém nome e endereço de clientes, então não compartilhe.

## Esqueci a senha
Na pasta do site, rode e depois recarregue o site:

    python -c "import sqlite3; b=sqlite3.connect('dados/loja.db'); b.execute(\"DELETE FROM conf WHERE k='senha'\"); b.commit()"

Uma nova senha aparece em `dados/senha-inicial.txt`.
