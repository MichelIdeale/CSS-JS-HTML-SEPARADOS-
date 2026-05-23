import express, { Request, Response, NextFunction } from 'express';
import sqlite3 from 'sqlite3';
import cors from 'cors';
import jwt from 'jsonwebtoken';

console.log("🚀 Iniciando servidor...");

const app = express();
app.use(cors());
app.use(express.json());

const CHAVE_SECRETA = "minha_chave_super_secreta_123";

// 🔹 Inicializa SQLite
const db = new sqlite3.Database('./clinica.sqlite', (err: Error | null) => {
    if (err) {
        console.error('❌ Erro ao conectar ao banco:', err.message);
    } else {
        console.log('✅ Banco de dados conectado.');
    }
});

// 🔹 Criação das tabelas e dados iniciais
// 🔹 Criação das tabelas e dados iniciais (AJUSTADO PARA RESETAR O ID 1)
db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS pacientes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS consultas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        paciente_id INTEGER,
        data_consulta TEXT,
        FOREIGN KEY (paciente_id) REFERENCES pacientes(id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS sintomas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        descricao TEXT NOT NULL
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS consulta_sintoma (
        consulta_id INTEGER,
        sintoma_id INTEGER,
        FOREIGN KEY (consulta_id) REFERENCES consultas(id),
        FOREIGN KEY (sintoma_id) REFERENCES sintomas(id),
        PRIMARY KEY (consulta_id, sintoma_id)
    )`);

    // Verificação e limpeza completa
    db.get("SELECT COUNT(*) AS count FROM pacientes", (err: Error | null, row: any) => {
        if (err) {
            console.error("Erro ao verificar dados iniciais:", err.message);
            return;
        }

        // Se a tabela estiver vazia ou se você quiser zerar tudo de novo
        if (row && row.count === 0) {
            console.log("📦 Banco vazio! Resetando contadores e inserindo dados...");
            
            // 🔥 Comando mágico que zera os contadores internos do SQLite
            db.run(`DELETE FROM sqlite_sequence WHERE name='pacientes'`);
            db.run(`DELETE FROM sqlite_sequence WHERE name='consultas'`);

            // Insere os dados padrão começando estritamente do 1
            db.run(`INSERT INTO pacientes (nome) VALUES ('Ana'), ('Carlos'), ('Beatriz')`);
            db.run(`INSERT INTO sintomas (descricao) VALUES ('Febre'), ('Dor de cabeça'), ('Tosse')`);
            db.run(`INSERT INTO consultas (paciente_id, data_consulta) VALUES 
                (1, '2026-04-10'), (2, '2026-04-11'), (3, '2026-04-12'), (1, '2026-04-15')`);
            db.run(`INSERT INTO consulta_sintoma (consulta_id, sintoma_id) VALUES 
                (1,1),(1,2),(2,3),(3,1),(4,1),(4,3)`);
        }
    });
});

// 🔹 Middleware opcional para proteger rotas com JWT (Caso queira mostrar para o professor)
function verificarJWT(req: Request, res: Response, next: NextFunction) {
    const token = req.headers['authorization']?.split(' ')[1]; // Espera o formato "Bearer TOKEN"
    
    if (!token) return res.status(401).json({ error: "Token não fornecido!" });

    jwt.verify(token, CHAVE_SECRETA, (err) => {
        if (err) return res.status(403).json({ error: "Token inválido ou expirado!" });
        next();
    });
}

// 🔹 Teste rápido da API
app.get('/', (req: Request, res: Response) => {
    res.send('✅ API funcionando!');
});

// 🔹 Rota de Login gerando JWT (CORRIGIDA COM CORRREÇÃO DE CORS)
app.post('/api/login', (req: Request, res: Response) => {
    // Libera explicitamente a resposta para o navegador aceitar a requisição vinda do front-end
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    const { usuario, senha } = req.body;

    // Usuário e senha fixos exigidos para o teste
    if (usuario === 'admin' && senha === '1234') {
        const token = jwt.sign({ usuario: 'admin' }, CHAVE_SECRETA, { expiresIn: '1h' });
        return res.json({ auth: true, token });
    }

    res.status(401).json({ error: "Usuário ou senha inválidos!" });
});

// 🔹 Etapa 5
app.get('/api/etapa5', (req: Request, res: Response) => {
    db.all("SELECT * FROM pacientes", [], (err: Error | null, rows: any[]) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ pacientes: rows });
    });
});

// 🔹 Etapa 6 - JOIN básico
app.get('/api/etapa6', (req: Request, res: Response) => {
    const sql = `
        SELECT p.nome, c.data_consulta 
        FROM pacientes p 
        JOIN consultas c ON p.id = c.paciente_id
    `;
    db.all(sql, [], (err: Error | null, rows: any[]) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// 🔹 Etapa 7 - JOIN completo
app.get('/api/etapa7', (req: Request, res: Response) => {
    const sql = `
        SELECT p.nome, s.descricao AS sintoma 
        FROM pacientes p
        JOIN consultas c ON p.id = c.paciente_id
        JOIN consulta_sintoma cs ON c.id = cs.consulta_id
        JOIN sintomas s ON cs.sintoma_id = s.id
    `;
    db.all(sql, [], (err: Error | null, rows: any[]) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// 🔹 Etapa 8 - Filtro
app.get('/api/etapa8', (req: Request, res: Response) => {
    const sql = `
        SELECT p.nome 
        FROM pacientes p
        JOIN consultas c ON p.id = c.paciente_id
        JOIN consulta_sintoma cs ON c.id = cs.consulta_id
        JOIN sintomas s ON cs.sintoma_id = s.id
        WHERE s.descricao = 'Febre'
    `;
    db.all(sql, [], (err: Error | null, rows: any[]) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// 🔹 Etapa 9 - Agregação
app.get('/api/etapa9', (req: Request, res: Response) => {
    const sql = `
        SELECT p.nome, COUNT(c.id) as total_consultas 
        FROM pacientes p
        LEFT JOIN consultas c ON p.id = c.paciente_id
        GROUP BY p.id
    `;
    db.all(sql, [], (err: Error | null, rows: any[]) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// 🔹 Etapa 10 - Desafio
app.get('/api/etapa10', (req: Request, res: Response) => {
    const sql = `
        SELECT s.descricao, COUNT(cs.sintoma_id) as frequencia
        FROM consulta_sintoma cs
        JOIN sintomas s ON cs.sintoma_id = s.id
        GROUP BY cs.sintoma_id
        ORDER BY frequencia DESC
        LIMIT 1
    `;
    db.get(sql, [], (err: Error | null, row: any) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(row);
    });
});

// 🔹 Rota PUT - Atualizar o nome do paciente
app.put('/api/pacientes/:id', (req: Request, res: Response) => {
    const { id } = req.params;
    const { nome } = req.body;

    if (!nome || nome.trim() === '') {
        return res.status(400).json({ error: "O nome não pode ser vazio." });
    }

    const sql = `UPDATE pacientes SET nome = ? WHERE id = ?`;
    db.run(sql, [nome, id], function (err: Error | null) {
        if (err) return res.status(500).json({ error: err.message });
        
        if (this.changes === 0) {
            return res.status(404).json({ error: "Paciente não encontrado." });
        }
        
        res.json({ message: "Paciente atualizado com sucesso!", id, nome });
    });
});

// 🔹 Rota DELETE - Deletar um paciente
app.delete('/api/pacientes/:id', (req: Request, res: Response) => {
    const { id } = req.params;

    const sql = `DELETE FROM pacientes WHERE id = ?`;
    db.run(sql, [id], function (err: Error | null) {
        if (err) return res.status(500).json({ error: err.message });

        if (this.changes === 0) {
            return res.status(404).json({ error: "Paciente não encontrado." });
        }

        res.json({ message: "Paciente deletado com sucesso!", id });
    });
});

// 🔹 POST Atendimento
interface AtendimentoBody {
    nome: string;
    sintoma: string;
}

app.post('/api/atendimento', (req: Request<{}, {}, AtendimentoBody>, res: Response) => {
    const { nome, sintoma } = req.body;

    if (
        typeof nome !== 'string' ||
        typeof sintoma !== 'string' ||
        nome.trim() === '' ||
        sintoma.trim() === '' ||
        !/^[A-Za-zÀ-ÿ\s]+$/.test(nome)
    ) {
        return res.status(400).json({
            error: "Nome inválido. Use apenas letras."
        });
    }

    const dataAtual = new Date().toISOString().split('T')[0];

    // 🔹 Busca paciente existente
    db.get(`SELECT id FROM pacientes WHERE nome = ?`, [nome], (err: Error | null, row: any) => {
        if (err) return res.status(500).json({ error: err.message });

        const inserirConsulta = (paciente_id: number) => {
            db.run(`INSERT INTO consultas (paciente_id, data_consulta) VALUES (?, ?)`,
                [paciente_id, dataAtual],
                function (err: Error | null) {
                    if (err) return res.status(500).json({ error: err.message });

                    const consulta_id = this.lastID;

                    db.get(`SELECT id FROM sintomas WHERE descricao = ?`, [sintoma],
                        (err: Error | null, row: any) => {
                            if (row) {
                                vincular(consulta_id, row.id);
                            } else {
                                db.run(`INSERT INTO sintomas (descricao) VALUES (?)`, [sintoma],
                                    function () {
                                        vincular(consulta_id, this.lastID);
                                    });
                            }
                        });

                    function vincular(c_id: number, s_id: number) {
                        db.run(`INSERT INTO consulta_sintoma (consulta_id, sintoma_id) VALUES (?, ?)`,
                            [c_id, s_id],
                            (err: Error | null) => {
                                if (err) return res.status(500).json({ error: err.message });

                                res.json({
                                    message: "Atendimento registrado com sucesso!",
                                    paciente: nome,
                                    sintoma: sintoma
                                });
                            });
                    }
                });
        };

        if (row) {
            inserirConsulta(row.id);
        } else {
            db.run(`INSERT INTO pacientes (nome) VALUES (?)`, [nome], function (err: Error | null) {
                if (err) return res.status(500).json({ error: err.message });
                inserirConsulta(this.lastID);
            });
        }
    });
});

// 🔹 Porta
const PORT: number = 3000;

app.listen(PORT, () => {
    console.log(`🔥 Servidor rodando em http://localhost:${PORT}`);
});

// 🔹 Captura erros silenciosos
process.on('uncaughtException', (err) => {
    console.error('❌ Erro não tratado:', err);
});